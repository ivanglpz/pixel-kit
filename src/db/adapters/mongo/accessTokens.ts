import { Types } from "mongoose";
import type {
  AccessTokenRecord,
  ChargedTokenRecord,
  NewAccessTokenRecord,
  TokenCharge,
  TokenWindowRecord,
} from "@/db/ports/records";
import type { AccessTokensRepository } from "@/db/ports/repositories";
import { AccessToken, type AccessTokenDocument } from "./schemas/accessTokens";
import { firstCreated, sessionOptions, type MongoSession } from "./session";

const CHARGED_FIELDS = "_id userId lastUsedAt";

type StoredToken = Pick<
  AccessTokenDocument,
  "_id" | "userId" | "name" | "prefix" | "createdAt" | "lastUsedAt"
>;

type ChargedToken = Pick<AccessTokenDocument, "_id" | "userId" | "lastUsedAt">;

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

function toChargedRecord(
  token: ChargedToken | null,
): ChargedTokenRecord | null {
  if (token === null) return null;
  return {
    id: token._id.toString(),
    userId: token.userId.toString(),
    lastUsedAt: token.lastUsedAt,
  };
}

function activeTokensOf(userId: string) {
  return { userId: new Types.ObjectId(userId), revokedAt: null };
}

export function createMongoAccessTokens(
  session: MongoSession,
): AccessTokensRepository {
  return {
    async listActive(userId: string): Promise<readonly AccessTokenRecord[]> {
      const tokens = await AccessToken.find(activeTokensOf(userId))
        .session(session)
        .select("userId name prefix createdAt lastUsedAt")
        .sort({ createdAt: -1 })
        .lean<StoredToken[]>();
      return tokens.map(toTokenRecord);
    },

    countActive(userId: string): Promise<number> {
      return AccessToken.countDocuments(activeTokensOf(userId)).session(
        session,
      );
    },

    async create(input: NewAccessTokenRecord): Promise<AccessTokenRecord> {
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
    },

    async revoke(userId: string, tokenId: string, now: Date): Promise<boolean> {
      const result = await AccessToken.updateOne(
        { _id: new Types.ObjectId(tokenId), ...activeTokensOf(userId) },
        { $set: { revokedAt: now } },
        sessionOptions(session),
      );
      return result.matchedCount > 0;
    },

    async chargeLiveWindow(
      hash: string,
      charge: TokenCharge,
    ): Promise<ChargedTokenRecord | null> {
      const token = await AccessToken.findOneAndUpdate(
        {
          hash,
          revokedAt: null,
          windowStartedAt: { $gt: charge.expiredUntil },
          windowCount: { $lte: charge.maxCountBeforeCharge },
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
    },

    async restartExpiredWindow(
      hash: string,
      charge: TokenCharge,
    ): Promise<ChargedTokenRecord | null> {
      const token = await AccessToken.findOneAndUpdate(
        {
          hash,
          revokedAt: null,
          windowStartedAt: { $lte: charge.expiredUntil },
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
    },

    async findWindow(hash: string): Promise<TokenWindowRecord | null> {
      const stored = await AccessToken.findOne({ hash, revokedAt: null })
        .session(session)
        .select("windowStartedAt windowCount")
        .lean<LimitedToken>();
      return stored === null
        ? null
        : { startedAt: stored.windowStartedAt, count: stored.windowCount };
    },
  };
}
