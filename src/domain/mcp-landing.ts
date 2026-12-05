import {
  buildConnectSnippet,
  mcpServerUrl,
  TOKEN_PLACEHOLDER,
  type ConnectClient,
  type ConnectInstruction,
} from "./access-tokens";

export const MCP_LANDING_CLIENTS = [
  "claude-code",
  "cursor",
  "claude-desktop",
  "windsurf",
] as const satisfies readonly ConnectClient[];

export const MCP_LANDING_AGENTS = [...MCP_LANDING_CLIENTS, "other"] as const;
export type McpLandingAgent = (typeof MCP_LANDING_AGENTS)[number];

export const MCP_LANDING_PROMPTS = [
  "landing",
  "dashboard",
  "mobile",
  "onboarding",
  "portfolio",
  "designSystem",
] as const;
export type McpLandingPrompt = (typeof MCP_LANDING_PROMPTS)[number];

export type McpLandingCtaLocation = "hero" | "step" | "final";

export interface McpLandingSetup {
  readonly agent: McpLandingAgent;
  readonly instruction: ConnectInstruction | null;
  readonly codeKind: "command" | "config";
  readonly code: string;
}

const GENERIC_SERVER_NAME = "pixel-kit";

export function toMcpLandingAgent(value: string): McpLandingAgent | null {
  return MCP_LANDING_AGENTS.find((agent) => agent === value) ?? null;
}

function isLandingClient(
  agent: McpLandingAgent,
): agent is (typeof MCP_LANDING_CLIENTS)[number] {
  return MCP_LANDING_CLIENTS.some((client) => client === agent);
}

function buildGenericConfig(origin: string): string {
  return JSON.stringify(
    {
      mcpServers: {
        [GENERIC_SERVER_NAME]: {
          url: mcpServerUrl(origin),
          headers: { Authorization: `Bearer ${TOKEN_PLACEHOLDER}` },
        },
      },
    },
    null,
    2,
  );
}

export function buildMcpLandingSetup(
  origin: string,
  agent: McpLandingAgent,
): McpLandingSetup {
  if (!isLandingClient(agent)) {
    return {
      agent,
      instruction: null,
      codeKind: "config",
      code: buildGenericConfig(origin),
    };
  }
  const snippet = buildConnectSnippet(origin, null, agent);
  return {
    agent,
    instruction: snippet.instruction,
    codeKind: snippet.codeKind,
    code: snippet.code,
  };
}
