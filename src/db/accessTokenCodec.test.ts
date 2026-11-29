import { describe, expect, it } from "vitest";
import {
  createAccessToken,
  hashAccessToken,
  readBearerToken,
} from "@/db/accessTokenCodec";

const JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIxMjMifQ.c2lnbmF0dXJl";

describe("createAccessToken", () => {
  it("starts with pk_ and carries 32 base64url bytes", () => {
    const token = createAccessToken();

    expect(token.startsWith("pk_")).toBe(true);
    expect(token.slice(3)).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(Buffer.from(token.slice(3), "base64url")).toHaveLength(32);
  });
});

describe("hashAccessToken", () => {
  it("is stable for the same token, different for another and never the plain text", () => {
    const token = createAccessToken();
    const other = createAccessToken();

    expect(hashAccessToken(token)).toBe(hashAccessToken(token));
    expect(hashAccessToken(token)).not.toBe(hashAccessToken(other));
    expect(hashAccessToken(token)).not.toBe(token);
    expect(hashAccessToken(token)).not.toContain(token.slice(3));
  });
});

describe("readBearerToken", () => {
  it("reads a Bearer pk_ token", () => {
    const token = createAccessToken();

    expect(readBearerToken(`Bearer ${token}`)).toBe(token);
  });

  it("reads the scheme without caring about case", () => {
    const token = createAccessToken();

    expect(readBearerToken(`bearer ${token}`)).toBe(token);
    expect(readBearerToken(`BEARER ${token}`)).toBe(token);
  });

  it.each([
    ["no header", undefined],
    ["no Bearer scheme", createAccessToken()],
    ["a JWT", `Bearer ${JWT}`],
    ["a raw JWT", JWT],
    ["a short pk_ token", "Bearer pk_short"],
    ["another scheme", `Basic ${createAccessToken()}`],
  ])("returns null for %s", (_label, header) => {
    expect(readBearerToken(header)).toBeNull();
  });
});
