import { describe, expect, it } from "vitest";
import {
  challengeFor,
  createAuthorizationCode,
  createClientId,
  createRefreshToken,
  hashSecret,
  isAuthorizationCode,
  isRefreshToken,
  verifyPkce,
} from "./oauthCodec";

const RFC_VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
const RFC_CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";

describe("PKCE", () => {
  it("derives the RFC 7636 challenge from its verifier", () => {
    expect(challengeFor(RFC_VERIFIER)).toBe(RFC_CHALLENGE);
  });

  it("accepts the matching verifier", () => {
    expect(verifyPkce(RFC_VERIFIER, RFC_CHALLENGE)).toBe(true);
  });

  it("rejects another verifier", () => {
    expect(verifyPkce(`${RFC_VERIFIER}x`, RFC_CHALLENGE)).toBe(false);
  });

  it("rejects a verifier that is too short even if it hashes to the challenge", () => {
    const shortVerifier = "short";
    expect(verifyPkce(shortVerifier, challengeFor(shortVerifier))).toBe(false);
  });
});

describe("secrets", () => {
  it("creates refresh tokens and codes the validators recognise", () => {
    expect(isRefreshToken(createRefreshToken())).toBe(true);
    expect(isAuthorizationCode(createAuthorizationCode())).toBe(true);
  });

  it("does not mix refresh tokens with authorization codes", () => {
    expect(isRefreshToken(createAuthorizationCode())).toBe(false);
    expect(isAuthorizationCode(createRefreshToken())).toBe(false);
  });

  it("never repeats", () => {
    expect(createRefreshToken()).not.toBe(createRefreshToken());
    expect(createClientId()).not.toBe(createClientId());
  });

  it("stores a stable hash, not the secret", () => {
    const token = createRefreshToken();
    expect(hashSecret(token)).toBe(hashSecret(token));
    expect(hashSecret(token)).not.toContain(token);
    expect(hashSecret(token)).toHaveLength(64);
  });
});
