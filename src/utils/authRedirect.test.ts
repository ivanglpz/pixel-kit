import { describe, expect, it } from "vitest";
import {
  buildAuthEntryHref,
  buildOAuthStartHref,
  resolveAuthRedirect,
  safeNext,
} from "@/utils/authRedirect";

describe("safeNext", () => {
  it("accepts a path inside /app", () => {
    expect(safeNext("/app/guest-import")).toBe("/app/guest-import");
    expect(safeNext("/app")).toBe("/app");
  });

  it("rejects other hosts, protocols and paths outside /app", () => {
    expect(safeNext("//evil.com")).toBeNull();
    expect(safeNext("https://evil.com/app")).toBeNull();
    expect(safeNext("/guest")).toBeNull();
    expect(safeNext("/application")).toBeNull();
    expect(safeNext("/app/../guest")).toBeNull();
    expect(safeNext("/app\\evil")).toBeNull();
  });

  it("rejects a missing or repeated query value", () => {
    expect(safeNext(undefined)).toBeNull();
    expect(safeNext(["/app/guest-import"])).toBeNull();
  });
});

describe("resolveAuthRedirect", () => {
  it("returns a safe next path or falls back to the home", () => {
    expect(resolveAuthRedirect("/app/guest-import")).toBe("/app/guest-import");
    expect(resolveAuthRedirect("//evil.com")).toBe("/app");
    expect(resolveAuthRedirect(undefined)).toBe("/app");
  });
});

describe("auth hrefs", () => {
  it("keeps next when switching between login and signup", () => {
    expect(buildAuthEntryHref("signup", "/app/guest-import")).toBe(
      "/signup?next=%2Fapp%2Fguest-import",
    );
    expect(buildAuthEntryHref("login", null)).toBe("/login");
  });

  it("passes next to the OAuth start route", () => {
    expect(buildOAuthStartHref("google", "/app/guest-import")).toBe(
      "/api/auth/google?next=%2Fapp%2Fguest-import",
    );
    expect(buildOAuthStartHref("github", null)).toBe("/api/auth/github");
  });
});
