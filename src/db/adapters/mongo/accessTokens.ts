import { Types } from "mongoose";
import { readStoredScopes, type TokenBinding } from "@/domain/mcp-oauth";
import type {
  AccessTokenRecord,
  ChargedTokenRecord,
  GrantUsageRecord,
  NewAccessTokenRecord,
  NewGrantTokenRecord,
  TokenCharge,
  TokenWindowRecord,
} from "@/db/ports/records";
import type { AccessTokensRepository } from "@/db/ports/repositories";
import { AccessToken, type AccessTokenDocument } from "./schemas/accessTokens";
import { firstCreated, sessionOptions, type MongoSession } from "./session";

const CHARGED_FIELDS = "_id userId lastUsedAt grantId organizationId scopes";

type StoredToken = Pick<
  AccessTokenDocument,
  "_id" | "userId" | "name" | "prefix" | "createdAt" | "lastUsedAt"
>;

type ChargedToken = Pick<
  AccessTokenDocument,
  "_id" | "userId" | "lastUsedAt" | "grantId" | "organizationId" | "scopes"
>;

type LimitedToken = Pick<
  AccessTokenDocument,
  "windowStartedAt" | "windowCount"
>;

function toTokenRecord(token: StoredToken): AccessTokenRecord {
  return {
    id: token._id.toString(),
    userId: token.userId.toString(),
    name: token.name,
    prefix: token.prefix,
    createdAt: token.createdAt,
    lastUsedAt: token.lastUsedAt,
  };
}

function hasValue<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function toBinding(token: ChargedToken): TokenBinding | null {
  const { grantId, organizationId } = token;
  if (!hasValue(grantId)) return { kind: "manual" };
  if (!hasValue(organizationId)) return null;
  return {
    kind: "grant",
    organizationId: organizationId.toString(),
    scopes: readStoredScopes(token.scopes ?? []),
  };
}

function toChargedRecord(
  token: ChargedToken | null,
): ChargedTokenRecord | null {
  if (token === null) return null;
  const binding = toBinding(token);
  if (binding === null) return null;
  return {
    id: token._id.toString(),
    userId: token.userId.toString(),
    lastUsedAt: token.lastUsedAt,
    binding,
  };
}

function activeTokensOf(userId: string) {
  return {
    userId: new Types.ObjectId(userId),
    revokedAt: null,
    grantId: null,
  };
}

function unexpired(now: Date) {
  return { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] };
}

function listActive(session: MongoSession) {
  return async (userId: string): Promise<readonly AccessTokenRecord[]> => {
    const tokens = await AccessToken.find(activeTokensOf(userId))
      .session(session)
      .select("userId name prefix createdAt lastUsedAt")
      .sort({ createdAt: -1 })
      .lean<StoredToken[]>();
    return tokens.map(toTokenRecord);
  };
}

function countActive(session: MongoSession) {
  return (userId: string): Promise<number> =>
    AccessToken.countDocuments(activeTokensOf(userId)).session(session);
}

function create(session: MongoSession) {
  return async (input: NewAccessTokenRecord): Promise<AccessTokenRecord> => {
    const created = await AccessToken.create(
      [
        {
          userId: new Types.ObjectId(input.userId),
          name: input.name,
          hash: input.hash,
          prefix: input.prefix,
        },
      ],
      sessionOptions(session),
    );
    return toTokenRecord(firstCreated(created));
  };
}

function revoke(session: MongoSession) {
  return async (
    userId: string,
    tokenId: string,
    now: Date,
  ): Promise<boolean> => {
    const result = await AccessToken.updateOne(
      { _id: new Types.ObjectId(tokenId), ...activeTokensOf(userId) },
      { $set: { revokedAt: now } },
      sessionOptions(session),
    );
    return result.matchedCount > 0;
  };
}

function chargeLiveWindow(session: MongoSession) {
  return async (
    hash: string,
    charge: TokenCharge,
  ): Promise<ChargedTokenRecord | null> => {
    const token = await AccessToken.findOneAndUpdate(
      {
        hash,
        revokedAt: null,
        windowStartedAt: { $gt: charge.expiredUntil },
        windowCount: { $lte: charge.maxCountBeforeCharge },
        ...unexpired(charge.now),
      },
      {
        $inc: { windowCount: charge.cost },
        $set: { lastUsedAt: charge.now },
      },
      sessionOptions(session),
    )
      .select(CHARGED_FIELDS)
      .lean<ChargedToken>();
    return toChargedRecord(token);
  };
}

function restartExpiredWindow(session: MongoSession) {
  return async (
    hash: string,
    charge: TokenCharge,
  ): Promise<ChargedTokenRecord | null> => {
    const token = await AccessToken.findOneAndUpdate(
      {
        hash,
        revokedAt: null,
        windowStartedAt: { $lte: charge.expiredUntil },
        ...unexpired(charge.now),
      },
      {
        $set: {
          windowStartedAt: charge.now,
          windowCount: charge.cost,
          lastUsedAt: charge.now,
        },
      },
      sessionOptions(session),
    )
      .select(CHARGED_FIELDS)
      .lean<ChargedToken>();
    return toChargedRecord(token);
  };
}

function findWindow(session: MongoSession) {
  return async (hash: string, now: Date): Promise<TokenWindowRecord | null> => {
    const stored = await AccessToken.findOne({
      hash,
      revokedAt: null,
      ...unexpired(now),
    })
      .session(session)
      .select("windowStartedAt windowCount")
      .lean<LimitedToken>();
    return stored === null
      ? null
      : { startedAt: stored.windowStartedAt, count: stored.windowCount };
  };
}

function createForGrant(session: MongoSession) {
  return async (input: NewGrantTokenRecord): Promise<void> => {
    const grantId = new Types.ObjectId(input.grantId);
    const previous = await AccessToken.findOne({ grantId })
      .session(session)
      .sort({ createdAt: -1 })
      .select("windowStartedAt windowCount")
      .lean<LimitedToken>();
    const created = await AccessToken.create(
      [
        {
          userId: new Types.ObjectId(input.userId),
          grantId,
          organizationId: new Types.ObjectId(input.organizationId),
          scopes: [...input.scopes],
          name: input.name,
          hash: input.hash,
          prefix: input.prefix,
          expiresAt: input.expiresAt,
          ...(previous === null
            ? {}
            : {
                windowStartedAt: previous.windowStartedAt,
                windowCount: previous.windowCount,
              }),
        },
      ],
      sessionOptions(session),
    );
    await AccessToken.updateMany(
      {
        grantId,
        revokedAt: null,
        _id: { $ne: firstCreated(created)._id },
      },
      { $set: { revokedAt: input.issuedAt } },
      sessionOptions(session),
    );
  };
}

function revokeForGrant(session: MongoSession) {
  return async (grantId: string, now: Date): Promise<void> => {
    await AccessToken.updateMany(
      { grantId: new Types.ObjectId(grantId), revokedAt: null },
      { $set: { revokedAt: now } },
      sessionOptions(session),
    );
  };
}

function revokeByHash(session: MongoSession) {
  return async (hash: string, now: Date): Promise<void> => {
    await AccessToken.updateOne(
      { hash, revokedAt: null },
      { $set: { revokedAt: now } },
      sessionOptions(session),
    );
  };
}

function lastUsedByGrant(session: MongoSession) {
  return async (
    grantIds: readonly string[],
  ): Promise<readonly GrantUsageRecord[]> => {
    if (grantIds.length === 0) return [];
    const usage = await AccessToken.aggregate<{
      readonly _id: Types.ObjectId;
      readonly lastUsedAt: Date | null;
    }>([
      {
        $match: {
          grantId: { $in: grantIds.map((id) => new Types.ObjectId(id)) },
        },
      },
      { $group: { _id: "$grantId", lastUsedAt: { $max: "$lastUsedAt" } } },
    ]).session(session);
    return usage.map((entry) => ({
      grantId: entry._id.toString(),
      lastUsedAt: entry.lastUsedAt,
    }));
  };
}

export function createMongoAccessTokens(
  session: MongoSession,
): AccessTokensRepository {
  return {
    listActive: listActive(session),
    countActive: countActive(session),
    create: create(session),
    revoke: revoke(session),
    chargeLiveWindow: chargeLiveWindow(session),
    restartExpiredWindow: restartExpiredWindow(session),
    findWindow: findWindow(session),
    createForGrant: createForGrant(session),
    revokeForGrant: revokeForGrant(session),
    revokeByHash: revokeByHash(session),
    lastUsedByGrant: lastUsedByGrant(session),
  };
}
