import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  signEmbedToken,
  verifyEmbedToken,
  type EmbedScope,
} from "./embedLinkCodec";

const KEY = new Uint8Array(32).fill(7);
const OTHER_KEY = new Uint8Array(32).fill(9);
const SCOPE: EmbedScope = { projectId: "project-1", pageId: "page-1" };
const NOW = 1_800_000_000_000;
const TTL_SECONDS = 900;
const EXPIRES_AT = NOW + TTL_SECONDS * 1000;

function signed(scope: EmbedScope = SCOPE): string {
  return signEmbedToken(scope, { key: KEY, now: NOW, ttlSeconds: TTL_SECONDS })
    .token;
}

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signRaw(encodedPayload: string, key: Uint8Array): string {
  const signature = createHmac("sha256", key)
    .update(`v1.${encodedPayload}`)
    .digest("base64url");
  return `v1.${encodedPayload}.${signature}`;
}

describe("signEmbedToken and verifyEmbedToken", () => {
  it("returns the scope of a token that was just signed", () => {
    expect(verifyEmbedToken(signed(), { key: KEY, now: NOW })).toEqual({
      kind: "valid",
      scope: SCOPE,
    });
  });

  it("reports when the token expires", () => {
    expect(
      signEmbedToken(SCOPE, { key: KEY, now: NOW, ttlSeconds: TTL_SECONDS })
        .expiresAt,
    ).toBe(EXPIRES_AT);
  });
});

describe("verifyEmbedToken expiry", () => {
  it("expires at the expiry second and after it", () => {
    const token = signed();

    expect(verifyEmbedToken(token, { key: KEY, now: EXPIRES_AT })).toEqual({
      kind: "expired",
    });
    expect(
      verifyEmbedToken(token, { key: KEY, now: EXPIRES_AT + 60_000 }),
    ).toEqual({ kind: "expired" });
  });

  it("is still valid one second before it expires", () => {
    expect(
      verifyEmbedToken(signed(), { key: KEY, now: EXPIRES_AT - 1000 }).kind,
    ).toBe("valid");
  });
});

describe("verifyEmbedToken tampering", () => {
  it("rejects a payload rewritten for another project or page", () => {
    const [version, , signature] = signed().split(".");
    const expiresAt = Math.floor(EXPIRES_AT / 1000);
    const otherProject = `${version}.${encode({ p: "project-2", g: "page-1", e: expiresAt })}.${signature}`;
    const otherPage = `${version}.${encode({ p: "project-1", g: "page-2", e: expiresAt })}.${signature}`;

    expect(verifyEmbedToken(otherProject, { key: KEY, now: NOW })).toEqual({
      kind: "invalid",
    });
    expect(verifyEmbedToken(otherPage, { key: KEY, now: NOW })).toEqual({
      kind: "invalid",
    });
  });

  it("rejects a signature made with another key", () => {
    const token = signEmbedToken(SCOPE, {
      key: OTHER_KEY,
      now: NOW,
      ttlSeconds: TTL_SECONDS,
    }).token;

    expect(verifyEmbedToken(token, { key: KEY, now: NOW })).toEqual({
      kind: "invalid",
    });
  });

  it("rejects a truncated or extended signature without throwing", () => {
    const token = signed();

    expect(
      verifyEmbedToken(token.slice(0, -4), { key: KEY, now: NOW }),
    ).toEqual({ kind: "invalid" });
    expect(verifyEmbedToken(`${token}AAAA`, { key: KEY, now: NOW })).toEqual({
      kind: "invalid",
    });
  });

  it("rejects tokens with missing parts", () => {
    for (const token of ["", "v1", "v1.abc", "v1.a.b.c", "..."]) {
      expect(verifyEmbedToken(token, { key: KEY, now: NOW })).toEqual({
        kind: "invalid",
      });
    }
  });
});

describe("verifyEmbedToken malformed tokens", () => {
  it("rejects broken base64 and broken JSON even when signed", () => {
    const notJson = Buffer.from("not json").toString("base64url");
    const wrongShape = encode({ p: 1, g: "page-1", e: "soon" });

    expect(
      verifyEmbedToken(signRaw(notJson, KEY), { key: KEY, now: NOW }),
    ).toEqual({ kind: "invalid" });
    expect(
      verifyEmbedToken(signRaw(wrongShape, KEY), { key: KEY, now: NOW }),
    ).toEqual({ kind: "invalid" });
    expect(verifyEmbedToken("v1.%%%.%%%", { key: KEY, now: NOW })).toEqual({
      kind: "invalid",
    });
  });

  it("rejects an unknown version", () => {
    const [, payload, signature] = signed().split(".");

    expect(
      verifyEmbedToken(`v2.${payload}.${signature}`, { key: KEY, now: NOW }),
    ).toEqual({ kind: "invalid" });
  });
});
