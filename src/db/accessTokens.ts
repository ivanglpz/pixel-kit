import {
  ACCESS_TOKEN_LIMIT,
  type AccessTokenSummary,
  type CreatedAccessToken,
} from "@/domain/access-tokens";
import { isEntityId } from "@/domain/ids";
import { reachOfBinding, type McpScope } from "@/domain/mcp-oauth";
import {
  decideRateLimit,
  MCP_RATE_LIMIT,
  resolveRateLimitCharge,
} from "@/utils/rateLimit";
import {
  createAccessToken,
  hashAccessToken,
  maskToken,
} from "./accessTokenCodec";
import { getDatabase } from "./ports/database";
import type {
  AccessTokenRecord,
  ChargedTokenRecord,
  TokenCharge,
} from "./ports/records";

export interface AgentIdentity {
  readonly userId: string;
  readonly tokenId: string;
  readonly organizationId: string | null;
  readonly scopes: readonly McpScope[];
}

export interface AgentContext extends AgentIdentity {
  readonly clientIp: string | null;
}

export type CreateTokenResult =
  | { readonly kind: "created"; readonly token: CreatedAccessToken }
  | { readonly kind: "limit-reached"; readonly limit: number };

export type VerifyTokenResult =
  | {
      readonly kind: "valid";
      readonly identity: AgentIdentity;
      readonly isFirstUse: boolean;
    }
  | { readonly kind: "invalid" }
  | { readonly kind: "rate-limited"; readonly retryAfterSeconds: number };

function toSummary(token: AccessTokenRecord): AccessTokenSummary {
  return {
    id: token.id,
    name: token.name,
    prefix: token.prefix,
    createdAt: token.createdAt.toISOString(),
    lastUsedAt:
      token.lastUsedAt === null ? null : token.lastUsedAt.toISOString(),
  };
}

export async function listTokens(
  userId: string,
): Promise<readonly AccessTokenSummary[]> {
  const db = await getDatabase();
  const tokens = await db.accessTokens.listActive(userId);
  return tokens.map(toSummary);
}

export async function createToken(
  userId: string,
  name: string,
): Promise<CreateTokenResult> {
  const db = await getDatabase();
  const activeCount = await db.accessTokens.countActive(userId);
  if (activeCount >= ACCESS_TOKEN_LIMIT) {
    return { kind: "limit-reached", limit: ACCESS_TOKEN_LIMIT };
  }
  const token = createAccessToken();
  const created = await db.accessTokens.create({
    userId,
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
  if (!isEntityId(tokenId)) return false;
  const db = await getDatabase();
  return db.accessTokens.revoke(userId, tokenId, new Date());
}

function toCharge(now: Date, cost: number): TokenCharge {
  const charge = resolveRateLimitCharge(now.getTime(), cost, MCP_RATE_LIMIT);
  return {
    now,
    cost,
    expiredUntil: new Date(charge.expiredUntil),
    maxCountBeforeCharge: charge.maxCountBeforeCharge,
  };
}

function toValidResult(token: ChargedTokenRecord): VerifyTokenResult {
  const reach = reachOfBinding(token.binding);
  return {
    kind: "valid",
    identity: {
      userId: token.userId,
      tokenId: token.id,
      organizationId: reach.organizationId,
      scopes: reach.scopes,
    },
    isFirstUse: token.binding.kind === "manual" && token.lastUsedAt === null,
  };
}

async function explainRejection(
  hash: string,
  now: Date,
  cost: number,
): Promise<VerifyTokenResult> {
  const db = await getDatabase();
  const stored = await db.accessTokens.findWindow(hash, now);
  if (stored === null) return { kind: "invalid" };
  const decision = decideRateLimit(
    { startedAt: stored.startedAt.getTime(), count: stored.count },
    now.getTime(),
    cost,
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
  cost: number,
): Promise<VerifyTokenResult> {
  const hash = hashAccessToken(token);
  const charge = toCharge(now, cost);
  const db = await getDatabase();
  const live = await db.accessTokens.chargeLiveWindow(hash, charge);
  if (live !== null) return toValidResult(live);
  const restarted = await db.accessTokens.restartExpiredWindow(hash, charge);
  if (restarted !== null) return toValidResult(restarted);
  const liveAfterRestart = await db.accessTokens.chargeLiveWindow(hash, charge);
  if (liveAfterRestart !== null) return toValidResult(liveAfterRestart);
  return explainRejection(hash, now, cost);
}
