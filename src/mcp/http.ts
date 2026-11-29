import type { IncomingMessage, ServerResponse } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { AgentContext } from "@/db/accessTokens";
import { MCP_RATE_LIMIT, type RequestCost } from "@/utils/rateLimit";
import { callCostOf } from "./call-cost";
import { createMcpServer } from "./server";
import { AGENT_TOOL_COSTS } from "./tools";

export function mcpCallCost(body: unknown): RequestCost {
  return callCostOf(body, AGENT_TOOL_COSTS, MCP_RATE_LIMIT.limit);
}

export async function handleMcpRequest(
  ctx: AgentContext,
  req: IncomingMessage,
  res: ServerResponse,
  body: unknown,
): Promise<void> {
  const server = createMcpServer(ctx);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  res.on("close", () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, body);
}
