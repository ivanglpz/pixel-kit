import { isValidObjectId, Types } from "mongoose";
import {
  ACCESS_TOKEN_LIMIT,
  type AccessTokenSummary,
  type CreatedAccessToken,
} from "@/utils/accessTokens";
import {
  decideRateLimit,
  DEFAULT_CALL_COST,
  MCP_RATE_LIMIT,
  resolveRateLimitCharge,
} from "@/utils/rateLimit";
import {
  createAccessToken,
  hashAccessToken,
  maskToken,
} from "./accessTokenCodec";
import { AccessToken, type AccessTokenDocument } from "./schemas/accessTokens";

export interface AgentContext {
  readonly userId: string;
  readonly tokenId: string;
}

export type CreateTokenResult =
  | { readonly kind: "created"; readonly token: CreatedAccessToken }
  | { readonly kind: "limit-reached"; readonly limit: number };

export type VerifyTokenResult =
  | { readonly kind: "valid"; readonly context: AgentContext }
  | { readonly kind: "invalid" }
  | { readonly kind: "rate-limited"; readonly retryAfterSeconds: number };

type StoredToken = Pick<
  AccessTokenDocument,
  "_id" | "name" | "prefix" | "createdAt" | "lastUsedAt"
>;

type ChargedToken = Pick<AccessTokenDocument, "_id" | "userId">;

type LimitedToken = Pick<
  AccessTokenDocument,
  "windowStartedAt" | "windowCount"
>;

function toSummary(token: StoredToken): AccessTokenSummary {
  return {
    id: token._id.toString(),
    name: token.name,
    prefix: token.prefix,
    createdAt: token.createdAt.toISOString(),
    lastUsedAt:
      token.lastUsedAt === null ? null : token.lastUsedAt.toISOString(),
  };
}

function activeTokensOf(userId: string) {
  return { userId: new Types.ObjectId(userId), revokedAt: null };
}

export async function listTokens(
  userId: string,
): Promise<readonly AccessTokenSummary[]> {
  const tokens = await AccessToken.find(activeTokensOf(userId))
    .select("name prefix createdAt lastUsedAt")
    .sort({ createdAt: -1 })
    .lean<StoredToken[]>();
  return tokens.map(toSummary);
}

export async function createToken(
  userId: string,
  name: string,
): Promise<CreateTokenResult> {
  const activeCount = await AccessToken.countDocuments(activeTokensOf(userId));
  if (activeCount >= ACCESS_TOKEN_LIMIT) {
    return { kind: "limit-reached", limit: ACCESS_TOKEN_LIMIT };
  }
  const token = createAccessToken();
  const created = await AccessToken.create({
    userId: new Types.ObjectId(userId),
    name: name.trim(),
    hash: hashAccessToken(token),
    prefix: maskToken(token),
  });
  return { kind: "created", token: { ...toSummary(created), token } };
}

export async function revokeToken(
  userId: string,
  tokenId: string,
): Promise<boolean> {
  if (!isValidObjectId(tokenId)) return false;
  const result = await AccessToken.updateOne(
    { _id: new Types.ObjectId(tokenId), ...activeTokensOf(userId) },
    { $set: { revokedAt: new Date() } },
  );
  return result.matchedCount > 0;
}

function toValidResult(token: ChargedToken): VerifyTokenResult {
  return {
    kind: "valid",
    context: { userId: token.userId.toString(), tokenId: token._id.toString() },
  };
}

function chargeLiveWindow(
  hash: string,
  now: Date,
): Promise<ChargedToken | null> {
  const charge = resolveRateLimitCharge(
    now.getTime(),
    DEFAULT_CALL_COST,
    MCP_RATE_LIMIT,
  );
  return AccessToken.findOneAndUpdate(
    {
      hash,
      revokedAt: null,
      windowStartedAt: { $gt: new Date(charge.expiredUntil) },
      windowCount: { $lte: charge.maxCountBeforeCharge },
    },
    { $inc: { windowCount: DEFAULT_CALL_COST }, $set: { lastUsedAt: now } },
  )
    .select("_id userId")
    .lean<ChargedToken>();
}

function restartExpiredWindow(
  hash: string,
  now: Date,
): Promise<ChargedToken | null> {
  const charge = resolveRateLimitCharge(
    now.getTime(),
    DEFAULT_CALL_COST,
    MCP_RATE_LIMIT,
  );
  return AccessToken.findOneAndUpdate(
    {
      hash,
      revokedAt: null,
      windowStartedAt: { $lte: new Date(charge.expiredUntil) },
    },
    {
      $set: {
        windowStartedAt: now,
        windowCount: DEFAULT_CALL_COST,
        lastUsedAt: now,
      },
    },
  )
    .select("_id userId")
    .lean<ChargedToken>();
}

async function explainRejection(
  hash: string,
  now: Date,
): Promise<VerifyTokenResult> {
  const stored = await AccessToken.findOne({ hash, revokedAt: null })
    .select("windowStartedAt windowCount")
    .lean<LimitedToken>();
  if (stored === null) return { kind: "invalid" };
  const decision = decideRateLimit(
    {
      startedAt: stored.windowStartedAt.getTime(),
      count: stored.windowCount,
    },
    now.getTime(),
    DEFAULT_CALL_COST,
    MCP_RATE_LIMIT,
  );
  return {
    kind: "rate-limited",
    retryAfterSeconds:
      decision.kind === "limited" ? decision.retryAfterSeconds : 1,
  };
}

export async function verifyToken(
  token: string,
  now: Date,
): Promise<VerifyTokenResult> {
  const hash = hashAccessToken(token);
  const live = await chargeLiveWindow(hash, now);
  if (live !== null) return toValidResult(live);
  const restarted = await restartExpiredWindow(hash, now);
  if (restarted !== null) return toValidResult(restarted);
  const liveAfterRestart = await chargeLiveWindow(hash, now);
  if (liveAfterRestart !== null) return toValidResult(liveAfterRestart);
  return explainRejection(hash, now);
}
