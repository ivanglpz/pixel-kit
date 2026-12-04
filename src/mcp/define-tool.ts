import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { AgentContext } from "@/db/accessTokens";
import {
  hasPermission,
  permissionForAccess,
  type ToolPermission,
} from "@/domain/mcp-oauth";

export const AGENT_ERROR_CODES = [
  "invalid_input",
  "not_found",
  "forbidden",
  "unreadable",
  "too_large",
  "conflict",
  "rejected",
  "rate_limited",
  "internal",
] as const;
export type AgentErrorCode = (typeof AGENT_ERROR_CODES)[number];

export const MAX_MCP_RESPONSE_BASE64_CHARS = 3_500_000;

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

type AnyToolResult = ToolResult | ImageToolResult | ImagesToolResult;

export interface AgentTool {
  readonly name: string;
  readonly cost: number;
  readonly register: (server: McpServer, ctx: AgentContext) => void;
}

export type ToolAccess = "read" | "write" | "destructive";

interface ToolDefinition<Shape extends z.ZodRawShape> {
  readonly name: string;
  readonly access: ToolAccess;
  readonly permission?: ToolPermission;
  readonly openWorld: boolean;
  readonly cost: number;
  readonly title: string;
  readonly description: string;
  readonly input: Shape;
  readonly run: (
    ctx: AgentContext,
    input: Readonly<z.output<z.ZodObject<Shape>>>,
  ) => Promise<AnyToolResult>;
}

const INTERNAL_MESSAGE =
  "internal: something went wrong on our side. Try again in a moment.";

function textResult(text: string, isError: boolean): CallToolResult {
  return { content: [{ type: "text", text }], isError };
}

function imagesOf(result: AnyToolResult): readonly ToolImage[] {
  if ("images" in result) return result.images;
  if ("image" in result) return [result.image];
  return [];
}

function successResult(result: AnyToolResult): CallToolResult {
  const images = imagesOf(result);
  if (images.length === 0) return textResult(result.text, false);
  return {
    content: [
      ...images.map((image) => ({
        type: "image" as const,
        data: image.base64,
        mimeType: image.mimeType,
      })),
      { type: "text", text: result.text },
    ],
    isError: false,
  };
}

function toAnnotations(access: ToolAccess, openWorld: boolean) {
  return {
    readOnlyHint: access === "read",
    destructiveHint: access === "destructive",
    openWorldHint: openWorld,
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

async function runTool<Shape extends z.ZodRawShape>(
  definition: ToolDefinition<Shape>,
  ctx: AgentContext,
  args: unknown,
): Promise<CallToolResult> {
  const parsed = z.object(definition.input).safeParse(args);
  if (!parsed.success) {
    return textResult(
      `invalid_input: ${describeIssues(parsed.error)}. Fix the arguments and call ${definition.name} again.`,
      true,
    );
  }
  try {
    return successResult(await definition.run(ctx, parsed.data));
  } catch (error) {
    if (error instanceof AgentToolError) {
      return textResult(`${error.code}: ${error.message}`, true);
    }
    console.error(`MCP tool ${definition.name} failed:`, error);
    return textResult(INTERNAL_MESSAGE, true);
  }
}

export function defineTool<Shape extends z.ZodRawShape>(
  definition: ToolDefinition<Shape>,
): AgentTool {
  const inputSchema: z.ZodRawShape = definition.input;
  const permission =
    definition.permission ?? permissionForAccess(definition.access);
  const register = (server: McpServer, ctx: AgentContext) => {
    if (!hasPermission(ctx.scopes, permission)) return;
    const handle = (args: unknown) => runTool(definition, ctx, args);
    server.registerTool(
      definition.name,
      {
        title: definition.title,
        description: definition.description,
        inputSchema,
        annotations: toAnnotations(definition.access, definition.openWorld),
      },
      handle,
    );
  };
  return { name: definition.name, cost: definition.cost, register };
}
