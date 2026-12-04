import type { AgentContext } from "@/db/accessTokens";
import {
  buildWwwAuthenticate,
  MCP_SCOPES,
  MISSING_TOKEN_CHALLENGE,
  type AuthChallenge,
} from "@/domain/mcp-oauth";

const PUBLIC_METHODS: readonly string[] = [
  "initialize",
  "notifications/initialized",
  "ping",
  "tools/list",
];

export const DISCOVERY_CONTEXT: AgentContext = {
  userId: "discovery",
  tokenId: "discovery",
  organizationId: null,
  scopes: MCP_SCOPES,
  clientIp: null,
};

const TOOL_CALL_METHOD = "tools/call";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPublicMessage(message: unknown): boolean {
  return (
    isRecord(message) &&
    typeof message.method === "string" &&
    PUBLIC_METHODS.includes(message.method)
  );
}

export function isPublicMcpBody(body: unknown): boolean {
  if (Array.isArray(body)) {
    const messages: unknown[] = body;
    return messages.length > 0 && messages.every(isPublicMessage);
  }
  return isPublicMessage(body);
}

function requestIdOf(
  message: Readonly<Record<string, unknown>>,
): string | number | null {
  const { id } = message;
  return typeof id === "string" || typeof id === "number" ? id : null;
}

export interface ToolAuthChallengeBody {
  readonly jsonrpc: "2.0";
  readonly id: string | number | null;
  readonly result: {
    readonly content: readonly {
      readonly type: "text";
      readonly text: string;
    }[];
    readonly isError: true;
    readonly _meta: { readonly "mcp/www_authenticate": readonly string[] };
  };
}

export function toolAuthChallengeBody(
  origin: string,
  body: unknown,
  challenge: AuthChallenge = MISSING_TOKEN_CHALLENGE,
): ToolAuthChallengeBody | null {
  if (!isRecord(body) || body.method !== TOOL_CALL_METHOD) return null;
  return {
    jsonrpc: "2.0",
    id: requestIdOf(body),
    result: {
      content: [{ type: "text", text: challenge.description }],
      isError: true,
      _meta: {
        "mcp/www_authenticate": [buildWwwAuthenticate(origin, challenge)],
      },
    },
  };
}
