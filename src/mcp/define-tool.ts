import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { AgentContext } from "@/db/accessTokens";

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

export class AgentToolError extends Error {
  readonly code: AgentErrorCode;

  constructor(code: AgentErrorCode, message: string) {
    super(message);
    this.name = "AgentToolError";
    this.code = code;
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

export interface AgentTool {
  readonly name: string;
  readonly cost: number;
  readonly register: (server: McpServer, ctx: AgentContext) => void;
}

export type ToolAccess = "read" | "write" | "destructive";

interface ToolDefinition<Shape extends z.ZodRawShape> {
  readonly name: string;
  readonly access: ToolAccess;
  readonly openWorld: boolean;
  readonly cost: number;
  readonly title: string;
  readonly description: string;
  readonly input: Shape;
  readonly run: (
    ctx: AgentContext,
    input: z.output<z.ZodObject<Shape>>,
  ) => Promise<ToolResult | ImageToolResult>;
}

const INTERNAL_MESSAGE =
  "internal: something went wrong on our side. Try again in a moment.";

function textResult(text: string, isError: boolean): CallToolResult {
  return { content: [{ type: "text", text }], isError };
}

function successResult(result: ToolResult | ImageToolResult): CallToolResult {
  if (!("image" in result)) return textResult(result.text, false);
  return {
    content: [
      {
        type: "image",
        data: result.image.base64,
        mimeType: result.image.mimeType,
      },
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

export function defineTool<Shape extends z.ZodRawShape>(
  definition: ToolDefinition<Shape>,
): AgentTool {
  const schema = z.object(definition.input);
  const inputSchema: z.ZodRawShape = definition.input;
  const register = (server: McpServer, ctx: AgentContext) => {
    const handle = async (args: unknown): Promise<CallToolResult> => {
      const parsed = schema.safeParse(args);
      if (!parsed.success) {
        return textResult(
          `invalid_input: ${describeIssues(parsed.error)}. Fix the arguments and call ${definition.name} again.`,
          true,
        );
      }
      try {
        const result = await definition.run(ctx, parsed.data);
        return successResult(result);
      } catch (error) {
        if (error instanceof AgentToolError) {
          return textResult(`${error.code}: ${error.message}`, true);
        }
        console.error(`MCP tool ${definition.name} failed:`, error);
        return textResult(INTERNAL_MESSAGE, true);
      }
    };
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
