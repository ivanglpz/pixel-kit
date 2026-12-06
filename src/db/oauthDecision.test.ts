import { afterEach, describe, expect, it, vi } from "vitest";
import { decideAuthorization } from "./oauthDecision";

const mocks = vi.hoisted(() => ({
  approveAuthorization: vi.fn(),
  denyAuthorization: vi.fn(),
}));

vi.mock("./mcpOAuth", () => mocks);

const headers = { host: "pixel-kit.test" };

afterEach(() => {
  vi.restoreAllMocks();
});

describe("decideAuthorization logging", () => {
  it("logs the allow decision with the redirect host and no query", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    mocks.approveAuthorization.mockResolvedValue({
      kind: "redirect",
      url: "https://chatgpt.com/cb?code=secret&state=s",
    });

    await decideAuthorization("u1", headers, {
      decision: "allow",
      params: {},
    });

    expect(JSON.parse(String(info.mock.calls[0]?.[0]))).toEqual({
      scope: "oauth",
      step: "decision",
      decision: "allow",
      result: "redirect",
      redirectHost: "chatgpt.com",
    });
  });
});

describe("decideAuthorization organization logging", () => {
  it("logs a denied organization", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    mocks.approveAuthorization.mockResolvedValue({
      kind: "organization-not-allowed",
    });

    const response = await decideAuthorization("u1", headers, {
      decision: "allow",
      params: {},
    });

    expect(response.status).toBe(403);
    expect(JSON.parse(String(info.mock.calls[0]?.[0]))).toEqual({
      scope: "oauth",
      step: "decision",
      decision: "allow",
      result: "organization-not-allowed",
    });
  });
});

describe("decideAuthorization deny logging", () => {
  it("logs the deny decision", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    mocks.denyAuthorization.mockResolvedValue({
      kind: "redirect",
      url: "https://chatgpt.com/cb?error=access_denied",
    });

    await decideAuthorization("u1", headers, { decision: "deny", params: {} });

    expect(JSON.parse(String(info.mock.calls[0]?.[0]))).toEqual({
      scope: "oauth",
      step: "decision",
      decision: "deny",
      result: "redirect",
      redirectHost: "chatgpt.com",
    });
  });
});
