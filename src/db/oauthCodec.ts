import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { isCodeVerifier } from "@/domain/mcp-oauth";

const SECRET_BYTES = 32;
const CLIENT_ID_BYTES = 16;

export const REFRESH_TOKEN_PREFIX = "pkr_";
export const AUTHORIZATION_CODE_PREFIX = "pkc_";
export const CLIENT_ID_PREFIX = "pkcl_";

const REFRESH_TOKEN_PATTERN = /^pkr_[A-Za-z0-9_-]{43}$/;
const AUTHORIZATION_CODE_PATTERN = /^pkc_[A-Za-z0-9_-]{43}$/;

export function createRefreshToken(): string {
  return `${REFRESH_TOKEN_PREFIX}${randomBytes(SECRET_BYTES).toString("base64url")}`;
}

export function createAuthorizationCode(): string {
  return `${AUTHORIZATION_CODE_PREFIX}${randomBytes(SECRET_BYTES).toString("base64url")}`;
}

export function createClientId(): string {
  return `${CLIENT_ID_PREFIX}${randomBytes(CLIENT_ID_BYTES).toString("base64url")}`;
}

export function isRefreshToken(value: string): boolean {
  return REFRESH_TOKEN_PATTERN.test(value);
}

export function isAuthorizationCode(value: string): boolean {
  return AUTHORIZATION_CODE_PATTERN.test(value);
}

export function hashSecret(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function challengeFor(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function verifyPkce(verifier: string, challenge: string): boolean {
  if (!isCodeVerifier(verifier)) return false;
  const expected = Buffer.from(challenge);
  const actual = Buffer.from(challengeFor(verifier));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
