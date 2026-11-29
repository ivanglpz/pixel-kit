import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AgentContext } from "@/db/accessTokens";
import { SERVER_INSTRUCTIONS } from "./design-guide";
import { registerPrompts } from "./prompts";
import { registerResources } from "./resources";
import { AGENT_TOOLS } from "./tools";

const SERVER_INFO = { name: "pixel-kit", version: "1.0.0" } as const;

export function createMcpServer(ctx: AgentContext): McpServer {
  const server = new McpServer(SERVER_INFO, {
    instructions: SERVER_INSTRUCTIONS,
  });
  AGENT_TOOLS.forEach((tool) => tool.register(server, ctx));
  registerResources(server);
  registerPrompts(server);
  return server;
}
