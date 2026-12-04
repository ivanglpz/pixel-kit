import { describe, expect, it } from "vitest";
import {
  buildProtectedResourceMetadata,
  buildWwwAuthenticate,
  isAllowedRedirectUri,
} from "../domain/mcp-oauth";
import { WELL_KNOWN_REWRITES } from "./well-known";

const ORIGIN = "https://pixel-kit.vercel.app";

function resolve(path: string): string | null {
  for (const rule of WELL_KNOWN_REWRITES) {
    if (rule.source === path) return rule.destination;
    if (rule.source.endsWith("/:path*")) {
      const prefix = rule.source.slice(0, -"/:path*".length);
      if (path.startsWith(`${prefix}/`)) return rule.destination;
    }
  }
  return null;
}

describe("well-known rewrites", () => {
  it("never opt out of the locale prefix, which makes Next skip them under i18n", () => {
    WELL_KNOWN_REWRITES.forEach((rule) => {
      expect("locale" in rule).toBe(false);
    });
  });

  it("serves the protected resource metadata with and without the /api/mcp suffix", () => {
    const route = "/api/oauth/metadata/protected-resource";
    expect(resolve("/.well-known/oauth-protected-resource")).toBe(route);
    expect(resolve("/.well-known/oauth-protected-resource/api/mcp")).toBe(
      route,
    );
  });

  it("serves the authorization server metadata, also under openid-configuration", () => {
    const route = "/api/oauth/metadata/authorization-server";
    expect(resolve("/.well-known/oauth-authorization-server")).toBe(route);
    expect(resolve("/.well-known/oauth-authorization-server/api/mcp")).toBe(
      route,
    );
    expect(resolve("/.well-known/openid-configuration")).toBe(route);
  });

  it("serves the OpenAI apps challenge", () => {
    expect(resolve("/.well-known/openai-apps-challenge")).toBe(
      "/api/oauth/metadata/openai-apps-challenge",
    );
  });

  it("matches the URL advertised in www-authenticate", () => {
    const advertised = "/.well-known/oauth-protected-resource/api/mcp";
    expect(buildWwwAuthenticate(ORIGIN)).toContain(
      `resource_metadata="${ORIGIN}${advertised}"`,
    );
    expect(resolve(advertised)).not.toBeNull();
    expect(buildProtectedResourceMetadata(ORIGIN).resource).toContain(ORIGIN);
  });
});

describe("codex redirect", () => {
  it.each([
    "http://127.0.0.1:54321/callback",
    "http://localhost:1455/auth/callback",
    "http://[::1]:40000/callback",
  ])("allows the loopback redirect %s", (uri) => {
    expect(isAllowedRedirectUri(uri)).toBe(true);
  });
});
