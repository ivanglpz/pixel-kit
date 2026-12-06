import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { AgentContext } from "@/db/accessTokens";
import {
  NO_CALL_SCOPE,
  recordAgentCall,
  resolveCallScope,
  type AgentCallScope,
} from "@/db/agentAudit";
import type { AgentToolAccess } from "@/domain/agent-audit";
import {
  hasPermission,
  permissionForAccess,
  securitySchemesFor,
  type ToolPermission,
} from "@/domain/mcp-oauth";
import {
  AGENT_ERROR_CODES,
  errorText,
  INTERNAL_ERROR_MESSAGE,
  toErrorPayload,
  type AgentErrorCode,
  type AgentErrorPayload,
} from "./error-payload";
import {
  sanitizeUserText,
  USER_CONTENT_DESCRIPTION,
  withUserContentNotice,
} from "./untrusted";

export { AGENT_ERROR_CODES, type AgentErrorCode };

export const MAX_MCP_RESPONSE_BASE64_CHARS = 3_500_000;

const MAX_ERROR_MESSAGE_CHARS = 2_000;
const REFERENCE_LENGTH = 8;

export class AgentToolError extends Error {
  override readonly name = "AgentToolError";

  constructor(
    readonly code: AgentErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export interface ToolResult {
  readonly text: string;
}

export interface ToolImage {
  readonly base64: string;
  readonly mimeType: "image/png";
}

export interface ImageToolResult extends ToolResult {
  readonly image: ToolImage;
}

export interface ImagesToolResult extends ToolResult {
  readonly images: readonly ToolImage[];
}

export interface WidgetToolResult extends ToolResult {
  readonly image: ToolImage | null;
  readonly structured: Readonly<Record<string, unknown>>;
  readonly hiddenMeta: Readonly<Record<string, unknown>>;
}

type PlainToolResult = ToolResult | ImageToolResult | ImagesToolResult;

type AnyToolResult = PlainToolResult | WidgetToolResult;

export type ToolAccess = AgentToolAccess;

export interface ToolMeta {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly access: ToolAccess;
  readonly idempotent: boolean;
  readonly openWorld: boolean;
  readonly returnsUserContent: boolean;
  readonly cost: number;
  readonly widgetUri: string | null;
}

export interface AgentTool {
  readonly name: string;
  readonly cost: number;
  readonly meta: ToolMeta;
  readonly register: (server: McpServer, ctx: AgentContext) => void;
}

interface ToolDefinition<
  Shape extends z.ZodRawShape,
  Result extends AnyToolResult = PlainToolResult,
> extends Omit<ToolMeta, "widgetUri"> {
  readonly permission?: ToolPermission;
  readonly input: Shape;
  readonly run: (
    ctx: AgentContext,
    input: Readonly<z.output<z.ZodObject<Shape>>>,
  ) => Promise<Result>;
}

interface WidgetToolDefinition<Shape extends z.ZodRawShape>
  extends ToolDefinition<Shape, WidgetToolResult> {
  readonly widgetUri: string;
}

function errorResult(payload: AgentErrorPayload): CallToolResult {
  const safe: AgentErrorPayload = {
    ...payload,
    message: sanitizeUserText(payload.message, MAX_ERROR_MESSAGE_CHARS),
  };
  return {
    content: [{ type: "text", text: errorText(safe) }],
    structuredContent: { error: safe },
    isError: true,
  };
}

function imagesOf(result: AnyToolResult): readonly ToolImage[] {
  if ("images" in result) return result.images;
  if ("image" in result) return result.image === null ? [] : [result.image];
  return [];
}

function contentOf(
  result: AnyToolResult,
  text: string,
): CallToolResult["content"] {
  return [
    ...imagesOf(result).map((image) => ({
      type: "image" as const,
      data: image.base64,
      mimeType: image.mimeType,
    })),
    { type: "text", text },
  ];
}

function successResult(
  result: AnyToolResult,
  returnsUserContent: boolean,
): CallToolResult {
  const text = returnsUserContent
    ? withUserContentNotice(result.text)
    : result.text;
  const content = contentOf(result, text);
  if ("structured" in result) {
    return {
      content,
      structuredContent: { ...result.structured },
      _meta: { ...result.hiddenMeta },
      isError: false,
    };
  }
  return { content, isError: false };
}

function toAnnotations(meta: ToolMeta) {
  return {
    title: meta.title,
    readOnlyHint: meta.access === "read",
    destructiveHint: meta.access === "destructive",
    idempotentHint: meta.access === "read" || meta.idempotent,
    openWorldHint: meta.openWorld,
  };
}

function describeIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const field = issue.path.length === 0 ? "input" : issue.path.join(".");
      return `${field} ${issue.message}`;
    })
    .join("; ");
}

function fieldOf(args: unknown, key: string): unknown {
  if (typeof args !== "object" || args === null) return null;
  return Reflect.get(args, key);
}

async function scopeOf(args: unknown): Promise<AgentCallScope> {
  try {
    return await resolveCallScope(
      fieldOf(args, "organizationId"),
      fieldOf(args, "projectId"),
    );
  } catch (error) {
    console.error("Agent audit scope lookup failed:", error);
    return NO_CALL_SCOPE;
  }
}

async function audit(
  ctx: AgentContext,
  meta: ToolMeta,
  args: unknown,
  startedAt: number,
  errorCode: AgentErrorCode | null,
): Promise<void> {
  const scope = await scopeOf(args);
  await recordAgentCall({
    userId: ctx.userId,
    tokenId: ctx.tokenId,
    scope,
    tool: meta.name,
    access: meta.access,
    outcome: errorCode === null ? "ok" : "error",
    errorCode,
    durationMs: Date.now() - startedAt,
  });
}

function toMeta<Shape extends z.ZodRawShape>(
  definition: ToolDefinition<Shape, AnyToolResult>,
  widgetUri: string | null,
): ToolMeta {
  return {
    name: definition.name,
    title: definition.title,
    description: definition.returnsUserContent
      ? `${definition.description} ${USER_CONTENT_DESCRIPTION}`
      : definition.description,
    access: definition.access,
    idempotent: definition.idempotent,
    openWorld: definition.openWorld,
    returnsUserContent: definition.returnsUserContent,
    cost: definition.cost,
    widgetUri,
  };
}

function registrationMeta(
  permission: ToolPermission,
  widgetUri: string | null,
): Record<string, unknown> {
  const securitySchemes = securitySchemesFor(permission);
  if (widgetUri === null) return { securitySchemes };
  return {
    securitySchemes,
    ui: { resourceUri: widgetUri },
    "openai/outputTemplate": widgetUri,
  };
}

interface CallFailure {
  readonly code: AgentErrorCode;
  readonly payload: AgentErrorPayload;
}

function failureOf(name: string, error: unknown): CallFailure {
  if (error instanceof AgentToolError) {
    return {
      code: error.code,
      payload: toErrorPayload(error.code, error.message),
    };
  }
  const reference = randomUUID().slice(0, REFERENCE_LENGTH);
  console.error(`MCP tool ${name} failed (ref ${reference}):`, error);
  return {
    code: "internal",
    payload: toErrorPayload("internal", INTERNAL_ERROR_MESSAGE, reference),
  };
}

async function callTool<Shape extends z.ZodRawShape>(
  definition: ToolDefinition<Shape, AnyToolResult>,
  meta: ToolMeta,
  ctx: AgentContext,
  args: unknown,
): Promise<CallToolResult> {
  const startedAt = Date.now();
  const parsed = z.object(definition.input).safeParse(args);
  if (!parsed.success) {
    await audit(ctx, meta, args, startedAt, "invalid_input");
    return errorResult(
      toErrorPayload(
        "invalid_input",
        `${describeIssues(parsed.error)}. Fix the arguments and call ${definition.name} again.`,
      ),
    );
  }
  try {
    const result = await definition.run(ctx, parsed.data);
    await audit(ctx, meta, parsed.data, startedAt, null);
    return successResult(result, definition.returnsUserContent);
  } catch (error) {
    const failure = failureOf(definition.name, error);
    await audit(ctx, meta, parsed.data, startedAt, failure.code);
    return errorResult(failure.payload);
  }
}

function build<Shape extends z.ZodRawShape>(
  definition: ToolDefinition<Shape, AnyToolResult>,
  widgetUri: string | null,
): AgentTool {
  const meta = toMeta(definition, widgetUri);
  const inputSchema: z.ZodRawShape = definition.input;
  const permission =
    definition.permission ?? permissionForAccess(definition.access);
  const register = (server: McpServer, ctx: AgentContext) => {
    if (!hasPermission(ctx.scopes, permission)) return;
    server.registerTool(
      meta.name,
      {
        title: meta.title,
        description: meta.description,
        inputSchema,
        annotations: toAnnotations(meta),
        _meta: registrationMeta(permission, widgetUri),
      },
      (args: unknown) => callTool(definition, meta, ctx, args),
    );
  };
  return { name: meta.name, cost: meta.cost, meta, register };
}

export function defineTool<Shape extends z.ZodRawShape>(
  definition: ToolDefinition<Shape>,
): AgentTool {
  return build(definition, null);
}

export function defineWidgetTool<Shape extends z.ZodRawShape>(
  definition: WidgetToolDefinition<Shape>,
): AgentTool {
  return build(definition, definition.widgetUri);
}
