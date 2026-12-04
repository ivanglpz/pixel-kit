import { describe, expect, it, vi } from "vitest";
import { denyAuthorization, loadAuthorizeContext } from "./mcpOAuth";

const ORIGIN = "https://pixel-kit.test";
const REDIRECT = "https://chatgpt.com/connector/oauth/cb_1";

vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    oauth: {
      findClient: vi.fn(async () => ({
        clientId: "client-1",
        name: "ChatGPT",
        redirectUris: [REDIRECT],
      })),
    },
  })),
}));
vi.mock("./organizations", () => ({ listUserOrganizations: vi.fn() }));
vi.mock("./organizationMembers", () => ({ findMembership: vi.fn() }));

const CHALLENGE = "a".repeat(43);

const raw = {
  response_type: "code",
  client_id: "client-1",
  redirect_uri: REDIRECT,
  code_challenge: CHALLENGE,
  code_challenge_method: "S256",
  state: "xyz",
};

describe("authorize responses carry iss (RFC 9207)", () => {
  it("adds iss to a denial redirect", async () => {
    const outcome = await denyAuthorization(raw, ORIGIN);
    expect(outcome.kind).toBe("redirect");
    const url = outcome.kind === "redirect" ? new URL(outcome.url) : null;
    expect(url?.searchParams.get("error")).toBe("access_denied");
    expect(url?.searchParams.get("iss")).toBe(ORIGIN);
  });

  it("adds iss to a validation error redirect", async () => {
    const outcome = await loadAuthorizeContext(
      "user-1",
      { ...raw, scope: "mcp:root" },
      ORIGIN,
    );
    const url = outcome.kind === "redirect" ? new URL(outcome.url) : null;
    expect(url?.searchParams.get("error")).toBe("invalid_scope");
    expect(url?.searchParams.get("iss")).toBe(ORIGIN);
  });
});
