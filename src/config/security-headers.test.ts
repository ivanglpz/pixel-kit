import { describe, expect, it } from "vitest";
import {
  NON_EMBED_PATH_PATTERN,
  securityHeaderRules,
} from "./security-headers";

const FRAME_DENY_PATTERN = new RegExp(`^${NON_EMBED_PATH_PATTERN}$`);

function keysOf(source: string): readonly string[] {
  return securityHeaderRules()
    .filter((rule) => rule.source === source)
    .flatMap((rule) => rule.headers.map((header) => header.key));
}

function frameDeniedOn(path: string): boolean {
  const rule = securityHeaderRules().find((candidate) =>
    candidate.headers.some((header) => header.key === "X-Frame-Options"),
  );
  return rule !== undefined && FRAME_DENY_PATTERN.test(path.slice(1));
}

describe("securityHeaderRules", () => {
  it("sends the base headers on every path", () => {
    expect(keysOf("/:path*")).toEqual([
      "X-Content-Type-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Strict-Transport-Security",
    ]);
  });

  it("denies framing on pages, the app and the api", () => {
    expect(frameDeniedOn("/")).toBe(true);
    expect(frameDeniedOn("/app/org-1")).toBe(true);
    expect(frameDeniedOn("/es/app/org-1")).toBe(true);
    expect(frameDeniedOn("/api/mcp")).toBe(true);
    expect(frameDeniedOn("/embedding")).toBe(true);
    expect(frameDeniedOn("/o/acme/project/home")).toBe(true);
  });

  it("leaves framing to the CSP only on the embed route", () => {
    expect(frameDeniedOn("/embed/v1.abc.def")).toBe(false);
    expect(frameDeniedOn("/es/embed/v1.abc.def")).toBe(false);
  });

  it("keeps X-Frame-Options out of the base rule", () => {
    expect(keysOf("/:path*")).not.toContain("X-Frame-Options");
  });
});
