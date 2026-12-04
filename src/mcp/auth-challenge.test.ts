import { describe, expect, it } from "vitest";
import { isPublicMcpBody, toolAuthChallengeBody } from "./auth-challenge";

const ORIGIN = "https://pixel-kit.test";

describe("isPublicMcpBody", () => {
  it("lets discovery methods through without a token", () => {
    ["initialize", "notifications/initialized", "ping", "tools/list"].forEach(
      (method) =>
        expect(isPublicMcpBody({ jsonrpc: "2.0", method })).toBe(true),
    );
  });

  it("keeps tool calls and resource reads behind the token", () => {
    expect(isPublicMcpBody({ method: "tools/call", params: {} })).toBe(false);
    expect(isPublicMcpBody({ method: "resources/read" })).toBe(false);
    expect(isPublicMcpBody({ method: "prompts/get" })).toBe(false);
  });

  it("rejects a batch that hides a tool call among discovery messages", () => {
    expect(
      isPublicMcpBody([{ method: "tools/list" }, { method: "tools/call" }]),
    ).toBe(false);
    expect(
      isPublicMcpBody([{ method: "initialize" }, { method: "tools/list" }]),
    ).toBe(true);
  });

  it("rejects empty or malformed bodies", () => {
    expect(isPublicMcpBody([])).toBe(false);
    expect(isPublicMcpBody(null)).toBe(false);
    expect(isPublicMcpBody("initialize")).toBe(false);
    expect(isPublicMcpBody({ method: 1 })).toBe(false);
  });
});

describe("toolAuthChallengeBody", () => {
  it("answers a tool call with isError and the www_authenticate meta", () => {
    const body = toolAuthChallengeBody(ORIGIN, {
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
    });
    expect(body?.id).toBe(7);
    expect(body?.result.isError).toBe(true);
    const [challenge] = body?.result._meta["mcp/www_authenticate"] ?? [];
    expect(challenge).toContain(
      `resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource/api/mcp"`,
    );
    expect(challenge).toContain('error="invalid_token"');
    expect(challenge).toContain("error_description=");
  });

  it("returns null for anything that is not a single tool call", () => {
    expect(toolAuthChallengeBody(ORIGIN, { method: "tools/list" })).toBeNull();
    expect(
      toolAuthChallengeBody(ORIGIN, [{ method: "tools/call" }]),
    ).toBeNull();
  });
});
