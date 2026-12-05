import { describe, expect, it } from "vitest";
import { TOKEN_PLACEHOLDER } from "./access-tokens";
import {
  buildMcpLandingSetup,
  MCP_LANDING_AGENTS,
  toMcpLandingAgent,
} from "./mcp-landing";

const ORIGIN = "https://pixel-kit.example";

describe("buildMcpLandingSetup", () => {
  it("gives every agent a setup that points at the MCP server with a token placeholder", () => {
    MCP_LANDING_AGENTS.forEach((agent) => {
      const setup = buildMcpLandingSetup(ORIGIN, agent);
      expect(setup.agent).toBe(agent);
      expect(setup.code).toContain(`${ORIGIN}/api/mcp`);
      expect(setup.code).toContain(TOKEN_PLACEHOLDER);
    });
  });

  it("builds a generic remote-server config for other agents", () => {
    const setup = buildMcpLandingSetup(ORIGIN, "other");
    expect(setup.instruction).toBeNull();
    expect(setup.codeKind).toBe("config");
    expect(JSON.parse(setup.code)).toEqual({
      mcpServers: {
        "pixel-kit": {
          url: `${ORIGIN}/api/mcp`,
          headers: { Authorization: `Bearer ${TOKEN_PLACEHOLDER}` },
        },
      },
    });
  });

  it("reuses the client snippet and its install instruction for known agents", () => {
    const setup = buildMcpLandingSetup(ORIGIN, "claude-code");
    expect(setup.codeKind).toBe("command");
    expect(setup.instruction?.key).toBe("terminal");
    expect(setup.code).toContain("claude mcp add");
  });
});

describe("toMcpLandingAgent", () => {
  it("accepts the listed agents and rejects anything else", () => {
    expect(toMcpLandingAgent("other")).toBe("other");
    expect(toMcpLandingAgent("cursor")).toBe("cursor");
    expect(toMcpLandingAgent("codex")).toBeNull();
  });
});
