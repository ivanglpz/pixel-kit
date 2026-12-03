import { createHash, randomBytes } from "node:crypto";

export const ACCESS_TOKEN_PREFIX = "pk_";

const TOKEN_BYTES = 32;
const VISIBLE_SUFFIX_LENGTH = 4;
const BEARER_SCHEME = "bearer";
const AUTHORIZATION_PATTERN = /^(\S+) +(\S+)$/;
const ACCESS_TOKEN_PATTERN = /^pk_[A-Za-z0-9_-]{43}$/;

export function createAccessToken(): string {
  return `${ACCESS_TOKEN_PREFIX}${randomBytes(TOKEN_BYTES).toString("base64url")}`;
}

export function hashAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function readBearerToken(header: unknown): string | null {
  if (typeof header !== "string") return null;
  const match = AUTHORIZATION_PATTERN.exec(header.trim());
  if (match === null) return null;
  const [, scheme, token] = match;
  if (scheme === undefined || token === undefined) return null;
  const isBearer = scheme.toLowerCase() === BEARER_SCHEME;
  return isBearer && ACCESS_TOKEN_PATTERN.test(token) ? token : null;
}

export function maskToken(token: string): string {
  return `${ACCESS_TOKEN_PREFIX}…${token.slice(-VISIBLE_SUFFIX_LENGTH)}`;
}
