import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const TOKEN_VERSION = "v1";
const TOKEN_PARTS = 3;
const MILLISECONDS_PER_SECOND = 1000;

export interface EmbedScope {
  readonly projectId: string;
  readonly pageId: string;
}

declare const verifiedEmbedScope: unique symbol;

export type VerifiedEmbedScope = EmbedScope & {
  readonly [verifiedEmbedScope]: true;
};

export type EmbedTokenRead =
  | { readonly kind: "valid"; readonly scope: VerifiedEmbedScope }
  | { readonly kind: "expired" }
  | { readonly kind: "invalid" };

export interface SignedEmbedToken {
  readonly token: string;
  readonly expiresAt: number;
}

export interface SignEmbedOptions {
  readonly key: Uint8Array;
  readonly now: number;
  readonly ttlSeconds: number;
}

export interface VerifyEmbedOptions {
  readonly key: Uint8Array;
  readonly now: number;
}

const payloadSchema = z.object({
  p: z.string().min(1),
  g: z.string().min(1),
  e: z.number().int(),
});

type EmbedPayload = z.output<typeof payloadSchema>;

function secondsOf(now: number): number {
  return Math.floor(now / MILLISECONDS_PER_SECOND);
}

function signatureOf(key: Uint8Array, encodedPayload: string): Buffer {
  return createHmac("sha256", key)
    .update(`${TOKEN_VERSION}.${encodedPayload}`)
    .digest();
}

function isAuthentic(
  key: Uint8Array,
  encodedPayload: string,
  encodedSignature: string,
): boolean {
  const expected = signatureOf(key, encodedPayload);
  const actual = Buffer.from(encodedSignature, "base64url");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function decodePayload(encodedPayload: string): EmbedPayload | null {
  try {
    const json: unknown = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    );
    const parsed = payloadSchema.safeParse(json);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function signEmbedToken(
  scope: EmbedScope,
  options: SignEmbedOptions,
): SignedEmbedToken {
  const expiresAtSeconds = secondsOf(options.now) + options.ttlSeconds;
  const payload: EmbedPayload = {
    p: scope.projectId,
    g: scope.pageId,
    e: expiresAtSeconds,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
    "base64url",
  );
  const signature = signatureOf(options.key, encodedPayload).toString(
    "base64url",
  );
  return {
    token: `${TOKEN_VERSION}.${encodedPayload}.${signature}`,
    expiresAt: expiresAtSeconds * MILLISECONDS_PER_SECOND,
  };
}

export function verifyEmbedToken(
  token: string,
  options: VerifyEmbedOptions,
): EmbedTokenRead {
  const parts = token.split(".");
  const [version, encodedPayload, encodedSignature] = parts;
  if (
    parts.length !== TOKEN_PARTS ||
    version !== TOKEN_VERSION ||
    encodedPayload === undefined ||
    encodedSignature === undefined ||
    !isAuthentic(options.key, encodedPayload, encodedSignature)
  ) {
    return { kind: "invalid" };
  }
  const payload = decodePayload(encodedPayload);
  if (payload === null) return { kind: "invalid" };
  if (secondsOf(options.now) >= payload.e) return { kind: "expired" };
  return {
    kind: "valid",
    scope: { projectId: payload.p, pageId: payload.g } as VerifiedEmbedScope,
  };
}
