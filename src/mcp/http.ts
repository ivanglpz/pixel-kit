import type { IncomingMessage, ServerResponse } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { AgentContext } from "@/db/accessTokens";
import { MCP_RATE_LIMIT, type RequestCost } from "@/utils/rateLimit";
import { callCostOf } from "./call-cost";
import { INTERNAL_ERROR_MESSAGE } from "./error-payload";
import { createMcpServer } from "./server";
import { AGENT_TOOL_COSTS } from "./tools";

const JSON_RPC_INTERNAL_ERROR = -32603;

export function mcpCallCost(body: unknown): RequestCost {
  return callCostOf(body, AGENT_TOOL_COSTS, MCP_RATE_LIMIT.limit);
}

function replyInternalError(res: ServerResponse): void {
  if (res.headersSent) return;
  res.writeHead(500, { "Content-Type": "application/json" });
  res.end(
    JSON.stringify({
      jsonrpc: "2.0",
      error: {
        code: JSON_RPC_INTERNAL_ERROR,
        message: INTERNAL_ERROR_MESSAGE,
        data: { code: "internal", retryable: true },
      },
      id: null,
    }),
  );
}

export async function handleMcpRequest(
  ctx: AgentContext,
  req: IncomingMessage,
  res: ServerResponse,
  body: unknown,
): Promise<void> {
  const server = createMcpServer(ctx);
  const transport = new StreamableHTTPServerTransport({
    enableJsonResponse: true,
  });
  res.on("close", () => {
    void transport.close();
    void server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  } catch (error) {
    console.error("MCP request failed:", error);
    replyInternalError(res);
  }
}
