import { describe, expect, it } from "vitest";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  addSeconds,
  buildAuthorizationServerMetadata,
  buildProtectedResourceMetadata,
  buildRedirectUrl,
  buildWwwAuthenticate,
  CLIENT_STATE_MAX_LENGTH,
  securitySchemesFor,
  decideRefresh,
  formatScopes,
  hasPermission,
  isAllowedRedirectUri,
  isExpired,
  matchesRegisteredRedirect,
  narrowScopes,
  normalizeScopes,
  parseAuthorizeParams,
  reachOfBinding,
  parseClientRegistration,
  parseScopeParam,
  permissionForAccess,
  readStoredScopes,
  secondsUntil,
  toConsentScopes,
} from "./mcp-oauth";

const ORIGIN = "https://pixel.example";
const NOW = new Date("2026-12-03T10:00:00.000Z");
const CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
const CLAUDE_CALLBACK = "https://claude.ai/api/mcp/auth_callback";

const validRaw = {
  client_id: "pkcl_abc",
  redirect_uri: CLAUDE_CALLBACK,
  response_type: "code",
  code_challenge: CHALLENGE,
  code_challenge_method: "S256",
  state: "xyz",
};

describe("scopes", () => {
  it("always keeps read when anything is granted", () => {
    expect(normalizeScopes(["mcp:delete"])).toEqual(["mcp:read", "mcp:delete"]);
    expect(normalizeScopes([])).toEqual([]);
  });

  it("asks for every scope when none is requested", () => {
    expect(parseScopeParam(null)).toEqual({
      kind: "ok",
      scopes: ["mcp:read", "mcp:edit", "mcp:delete"],
    });
  });

  it("rejects an unknown scope instead of ignoring it", () => {
    expect(parseScopeParam("mcp:read admin")).toEqual({
      kind: "invalid",
      unknown: ["admin"],
    });
  });

  it("orders and deduplicates the scope string", () => {
    expect(formatScopes(["mcp:edit", "mcp:read", "mcp:edit"])).toBe(
      "mcp:read mcp:edit",
    );
  });

  it("drops unknown stored values", () => {
    expect(readStoredScopes(["mcp:edit", "root"])).toEqual([
      "mcp:read",
      "mcp:edit",
    ]);
  });
});

describe("scope permissions", () => {
  it("maps tool access to the permission it needs", () => {
    expect(permissionForAccess("read")).toBe("read");
    expect(permissionForAccess("write")).toBe("edit");
    expect(permissionForAccess("destructive")).toBe("delete");
  });

  it("denies deleting without the delete scope", () => {
    const scopes = readStoredScopes(["mcp:edit"]);
    expect(hasPermission(scopes, "edit")).toBe(true);
    expect(hasPermission(scopes, "delete")).toBe(false);
  });

  it("never lets the user widen what the app asked for", () => {
    expect(narrowScopes(["mcp:read"], ["mcp:read", "mcp:delete"])).toEqual([
      "mcp:read",
    ]);
    expect(
      toConsentScopes(["mcp:read", "mcp:edit"], ["mcp:delete", "mcp:edit"]),
    ).toEqual(["mcp:read", "mcp:edit"]);
  });

  it("grants nothing beyond what the user kept checked", () => {
    expect(toConsentScopes(["mcp:read", "mcp:edit"], [])).toEqual([]);
    expect(toConsentScopes(["mcp:read", "mcp:edit"], ["mcp:read"])).toEqual([
      "mcp:read",
    ]);
  });
});

describe("expiry", () => {
  it("expires exactly at the deadline", () => {
    const expiresAt = addSeconds(NOW, ACCESS_TOKEN_TTL_SECONDS);
    expect(isExpired(expiresAt, NOW)).toBe(false);
    expect(isExpired(expiresAt, expiresAt)).toBe(true);
  });

  it("reports the seconds left and never goes negative", () => {
    const expiresAt = addSeconds(NOW, 90);
    expect(secondsUntil(expiresAt, NOW)).toBe(90);
    expect(secondsUntil(expiresAt, addSeconds(NOW, 500))).toBe(0);
  });
});

describe("decideRefresh", () => {
  const state = {
    currentHash: "current",
    previousHash: "previous",
    expiresAt: addSeconds(NOW, 60),
    isRevoked: false,
  };

  it("rotates the current refresh token", () => {
    expect(decideRefresh(state, "current", NOW)).toEqual({ kind: "rotate" });
  });

  it("flags the replay of the rotated-out token", () => {
    expect(decideRefresh(state, "previous", NOW)).toEqual({
      kind: "reuse-detected",
    });
  });

  it("rejects a token it never issued", () => {
    expect(decideRefresh(state, "other", NOW)).toEqual({ kind: "invalid" });
  });

  it("rejects an expired refresh token", () => {
    expect(decideRefresh(state, "current", addSeconds(NOW, 61))).toEqual({
      kind: "expired",
    });
  });

  it("rejects everything once the grant is revoked", () => {
    const revoked = { ...state, isRevoked: true };
    expect(decideRefresh(revoked, "current", NOW)).toEqual({ kind: "invalid" });
    expect(decideRefresh(revoked, "previous", NOW)).toEqual({
      kind: "invalid",
    });
  });
});

describe("redirect allowlist", () => {
  it.each([
    CLAUDE_CALLBACK,
    "https://claude.com/api/mcp/auth_callback",
    "https://chatgpt.com/connector_platform_oauth_redirect",
    "https://platform.openai.com/apps-manage/oauth",
    "https://chatgpt.com/connector/oauth/abc123_-",
    "http://localhost:6274/oauth/callback",
    "http://127.0.0.1:33418/callback",
  ])("allows %s", (uri) => {
    expect(isAllowedRedirectUri(uri)).toBe(true);
  });

  it.each([
    "https://evil.example/api/mcp/auth_callback",
    "https://claude.ai.evil.example/api/mcp/auth_callback",
    "https://claude.ai/other",
    "http://claude.ai/api/mcp/auth_callback",
    "https://localhost/callback",
    "http://localhost.evil.example/callback",
    "http://user:pass@localhost/callback",
    "https://chatgpt.com/connector/oauth/abc?x=1",
    "javascript:alert(1)",
    "not a url",
  ])("rejects %s", (uri) => {
    expect(isAllowedRedirectUri(uri)).toBe(false);
  });
});

describe("registered redirect matching", () => {
  it("lets a loopback client change only its port", () => {
    const registered = ["http://localhost:3000/cb"];
    expect(
      matchesRegisteredRedirect(registered, "http://localhost:4567/cb"),
    ).toBe(true);
    expect(
      matchesRegisteredRedirect(registered, "http://localhost:4567/x"),
    ).toBe(false);
  });

  it("requires an exact match for hosted redirects", () => {
    const registered = [CLAUDE_CALLBACK];
    expect(matchesRegisteredRedirect(registered, CLAUDE_CALLBACK)).toBe(true);
    expect(
      matchesRegisteredRedirect(registered, `${CLAUDE_CALLBACK}?next=1`),
    ).toBe(false);
  });
});

describe("parseClientRegistration", () => {
  it("accepts an allowed redirect and defaults the name", () => {
    expect(
      parseClientRegistration({ redirect_uris: [CLAUDE_CALLBACK] }),
    ).toEqual({
      kind: "ok",
      name: "MCP client",
      redirectUris: [CLAUDE_CALLBACK],
    });
  });

  it("rejects a registration with a redirect outside the allowlist", () => {
    const parsed = parseClientRegistration({
      redirect_uris: [CLAUDE_CALLBACK, "https://evil.example/cb"],
    });
    expect(parsed.kind).toBe("invalid");
  });

  it.each([null, "x", {}, { redirect_uris: [] }, { redirect_uris: [1] }])(
    "rejects the malformed body %j",
    (body) => {
      expect(parseClientRegistration(body).kind).toBe("invalid");
    },
  );
});

describe("parseAuthorizeParams", () => {
  it("accepts a PKCE S256 request and defaults to every scope", () => {
    const parsed = parseAuthorizeParams(validRaw, ORIGIN);
    expect(parsed).toEqual({
      kind: "ok",
      params: {
        clientId: "pkcl_abc",
        redirectUri: CLAUDE_CALLBACK,
        codeChallenge: CHALLENGE,
        scopes: ["mcp:read", "mcp:edit", "mcp:delete"],
        state: "xyz",
        resource: null,
      },
    });
  });

  it("never redirects to an unknown redirect_uri", () => {
    expect(
      parseAuthorizeParams(
        { ...validRaw, redirect_uri: "https://evil.example/cb" },
        ORIGIN,
      ),
    ).toEqual({ kind: "client-error", reason: "invalid_redirect_uri" });
  });
});

describe("parseAuthorizeParams state length", () => {
  const OPENAI_PREFIX = "openai_platform_oauth_relay__";

  it("accepts the 757 character state OpenAI sends and keeps it intact", () => {
    const state = `${OPENAI_PREFIX}${"A".repeat(757 - OPENAI_PREFIX.length)}`;
    expect(state).toHaveLength(757);
    expect(parseAuthorizeParams({ ...validRaw, state }, ORIGIN)).toMatchObject({
      kind: "ok",
      params: { state },
    });
  });

  it("accepts a state of exactly the maximum length", () => {
    const state = "s".repeat(CLIENT_STATE_MAX_LENGTH);
    expect(parseAuthorizeParams({ ...validRaw, state }, ORIGIN).kind).toBe(
      "ok",
    );
  });

  it("rejects a state of 2049 characters", () => {
    const state = "s".repeat(2049);
    expect(parseAuthorizeParams({ ...validRaw, state }, ORIGIN)).toMatchObject({
      kind: "redirect-error",
      error: "invalid_request",
    });
  });

  it("sends the state back untouched in the redirect url", () => {
    const state = `${OPENAI_PREFIX}${"Zm9v+/=".repeat(100)}`;
    const url = new URL(
      buildRedirectUrl(CLAUDE_CALLBACK, { code: "c", state }),
    );
    expect(url.searchParams.get("state")).toBe(state);
  });
});

describe("parseAuthorizeParams PKCE", () => {
  it("requires PKCE with S256", () => {
    const missing = parseAuthorizeParams(
      { ...validRaw, code_challenge: undefined },
      ORIGIN,
    );
    const plain = parseAuthorizeParams(
      { ...validRaw, code_challenge_method: "plain" },
      ORIGIN,
    );
    expect(missing).toMatchObject({ kind: "redirect-error" });
    expect(plain).toMatchObject({ kind: "redirect-error" });
  });

  it("answers an unsupported response_type back to the app with its state", () => {
    expect(
      parseAuthorizeParams({ ...validRaw, response_type: "token" }, ORIGIN),
    ).toMatchObject({
      kind: "redirect-error",
      error: "unsupported_response_type",
      state: "xyz",
    });
  });
});

describe("parseAuthorizeParams validation", () => {
  it("rejects a resource that isn't this MCP server", () => {
    expect(
      parseAuthorizeParams(
        { ...validRaw, resource: "https://other.example/mcp" },
        ORIGIN,
      ),
    ).toMatchObject({ kind: "redirect-error", error: "invalid_target" });
    expect(
      parseAuthorizeParams(
        { ...validRaw, resource: `${ORIGIN}/api/mcp` },
        ORIGIN,
      ).kind,
    ).toBe("ok");
  });

  it("rejects an unknown scope", () => {
    expect(
      parseAuthorizeParams({ ...validRaw, scope: "mcp:root" }, ORIGIN),
    ).toMatchObject({ kind: "redirect-error", error: "invalid_scope" });
  });
});

describe("buildRedirectUrl", () => {
  it("adds only the params that have a value", () => {
    expect(buildRedirectUrl(CLAUDE_CALLBACK, { code: "c", state: null })).toBe(
      `${CLAUDE_CALLBACK}?code=c`,
    );
  });
});

describe("metadata", () => {
  it("describes the resource and its authorization server", () => {
    expect(buildProtectedResourceMetadata(ORIGIN)).toMatchObject({
      resource: `${ORIGIN}/api/mcp`,
      authorization_servers: [ORIGIN],
    });
  });

  it("advertises PKCE S256, refresh and dynamic registration", () => {
    expect(buildAuthorizationServerMetadata(ORIGIN)).toMatchObject({
      issuer: ORIGIN,
      authorization_endpoint: `${ORIGIN}/oauth/authorize`,
      token_endpoint: `${ORIGIN}/api/oauth/token`,
      registration_endpoint: `${ORIGIN}/api/oauth/register`,
      revocation_endpoint: `${ORIGIN}/api/oauth/revoke`,
      code_challenge_methods_supported: ["S256"],
      grant_types_supported: ["authorization_code", "refresh_token"],
    });
  });
});

describe("challenge and security schemes", () => {
  it("announces the iss parameter on authorize responses (RFC 9207)", () => {
    expect(
      buildAuthorizationServerMetadata(ORIGIN)
        .authorization_response_iss_parameter_supported,
    ).toBe(true);
  });

  it("adds error and error_description to a challenge", () => {
    const header = buildWwwAuthenticate(ORIGIN, {
      error: "invalid_token",
      description: 'Connect "pixel-kit".',
    });
    expect(header).toContain('error="invalid_token"');
    expect(header).toContain("error_description=\"Connect 'pixel-kit'.\"");
  });

  it("maps each permission to an oauth2 scheme with its scope", () => {
    expect(securitySchemesFor("read")).toEqual([
      { type: "oauth2", scopes: ["mcp:read"] },
    ]);
    expect(securitySchemesFor("edit")).toEqual([
      { type: "oauth2", scopes: ["mcp:edit"] },
    ]);
    expect(securitySchemesFor("delete")).toEqual([
      { type: "oauth2", scopes: ["mcp:delete"] },
    ]);
  });

  it("points the 401 challenge at the resource metadata", () => {
    expect(buildWwwAuthenticate(ORIGIN)).toBe(
      `Bearer realm="pixel-kit", resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource/api/mcp"`,
    );
  });
});

describe("reachOfBinding", () => {
  it("lets a manual token reach every organization and permission", () => {
    expect(reachOfBinding({ kind: "manual" })).toEqual({
      organizationId: null,
      scopes: ["mcp:read", "mcp:edit", "mcp:delete"],
    });
  });

  it("keeps a grant to its organization and its scopes", () => {
    expect(
      reachOfBinding({
        kind: "grant",
        organizationId: "org-1",
        scopes: ["mcp:read"],
      }),
    ).toEqual({ organizationId: "org-1", scopes: ["mcp:read"] });
  });
});
