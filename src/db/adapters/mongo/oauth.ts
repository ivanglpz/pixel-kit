import { Types } from "mongoose";
import { readStoredScopes } from "@/domain/mcp-oauth";
import type {
  AuthorizationCodeRecord,
  GrantRecord,
  GrantRotation,
  NewAuthorizationCodeRecord,
  NewGrantRecord,
  OAuthClientRecord,
} from "@/db/ports/records";
import type { OAuthRepository } from "@/db/ports/repositories";
import {
  OAuthClient,
  OAuthCode,
  OAuthGrant,
  type OAuthClientDocument,
  type OAuthCodeDocument,
  type OAuthGrantDocument,
} from "./schemas/oauth";
import { firstCreated, sessionOptions, type MongoSession } from "./session";

function toClientRecord(client: OAuthClientDocument): OAuthClientRecord {
  return {
    clientId: client.clientId,
    name: client.name,
    redirectUris: client.redirectUris,
  };
}

function toCodeRecord(code: OAuthCodeDocument): AuthorizationCodeRecord {
  return {
    clientId: code.clientId,
    userId: code.userId.toString(),
    organizationId: code.organizationId.toString(),
    scopes: readStoredScopes(code.scopes),
    redirectUri: code.redirectUri,
    codeChallenge: code.codeChallenge,
  };
}

function toGrantRecord(grant: OAuthGrantDocument): GrantRecord {
  return {
    id: grant._id.toString(),
    userId: grant.userId.toString(),
    clientId: grant.clientId,
    clientName: grant.clientName,
    organizationId: grant.organizationId.toString(),
    scopes: readStoredScopes(grant.scopes),
    refreshHash: grant.refreshHash,
    previousRefreshHash: grant.previousRefreshHash ?? null,
    refreshExpiresAt: grant.refreshExpiresAt,
    createdAt: grant.createdAt,
    revokedAt: grant.revokedAt ?? null,
  };
}

function createClient(session: MongoSession) {
  return async (input: OAuthClientRecord): Promise<void> => {
    await OAuthClient.create(
      [
        {
          clientId: input.clientId,
          name: input.name,
          redirectUris: [...input.redirectUris],
        },
      ],
      sessionOptions(session),
    );
  };
}

function findClient(session: MongoSession) {
  return async (clientId: string): Promise<OAuthClientRecord | null> => {
    const client = await OAuthClient.findOne({ clientId })
      .session(session)
      .lean<OAuthClientDocument>();
    return client === null ? null : toClientRecord(client);
  };
}

function createCode(session: MongoSession) {
  return async (input: NewAuthorizationCodeRecord): Promise<void> => {
    await OAuthCode.create(
      [
        {
          hash: input.hash,
          clientId: input.clientId,
          userId: new Types.ObjectId(input.userId),
          organizationId: new Types.ObjectId(input.organizationId),
          scopes: [...input.scopes],
          redirectUri: input.redirectUri,
          codeChallenge: input.codeChallenge,
          expiresAt: input.expiresAt,
        },
      ],
      sessionOptions(session),
    );
  };
}

function consumeCode(session: MongoSession) {
  return async (
    hash: string,
    now: Date,
  ): Promise<AuthorizationCodeRecord | null> => {
    const code = await OAuthCode.findOneAndUpdate(
      { hash, usedAt: null, expiresAt: { $gt: now } },
      { $set: { usedAt: now } },
      sessionOptions(session),
    ).lean<OAuthCodeDocument>();
    return code === null ? null : toCodeRecord(code);
  };
}

function createGrant(session: MongoSession) {
  return async (input: NewGrantRecord): Promise<GrantRecord> => {
    const created = await OAuthGrant.create(
      [
        {
          userId: new Types.ObjectId(input.userId),
          clientId: input.clientId,
          clientName: input.clientName,
          organizationId: new Types.ObjectId(input.organizationId),
          scopes: [...input.scopes],
          refreshHash: input.refreshHash,
          refreshExpiresAt: input.refreshExpiresAt,
          createdAt: input.createdAt,
        },
      ],
      sessionOptions(session),
    );
    return toGrantRecord(firstCreated(created));
  };
}

function findGrantByRefresh(session: MongoSession) {
  return async (hash: string): Promise<GrantRecord | null> => {
    const grant = await OAuthGrant.findOne({
      $or: [{ refreshHash: hash }, { previousRefreshHash: hash }],
    })
      .session(session)
      .lean<OAuthGrantDocument>();
    return grant === null ? null : toGrantRecord(grant);
  };
}

function rotateRefresh(session: MongoSession) {
  return async (rotation: GrantRotation): Promise<GrantRecord | null> => {
    const grant = await OAuthGrant.findOneAndUpdate(
      {
        refreshHash: rotation.presentedHash,
        revokedAt: null,
        refreshExpiresAt: { $gt: rotation.now },
      },
      {
        $set: {
          refreshHash: rotation.nextHash,
          previousRefreshHash: rotation.presentedHash,
          refreshExpiresAt: rotation.nextExpiresAt,
        },
      },
      { ...sessionOptions(session), new: true },
    ).lean<OAuthGrantDocument>();
    return grant === null ? null : toGrantRecord(grant);
  };
}

function revokeGrant(session: MongoSession) {
  return async (grantId: string, now: Date): Promise<void> => {
    await OAuthGrant.updateOne(
      { _id: new Types.ObjectId(grantId), revokedAt: null },
      { $set: { revokedAt: now } },
      sessionOptions(session),
    );
  };
}

function revokeGrantForUser(session: MongoSession) {
  return async (
    userId: string,
    grantId: string,
    now: Date,
  ): Promise<boolean> => {
    const result = await OAuthGrant.updateOne(
      {
        _id: new Types.ObjectId(grantId),
        userId: new Types.ObjectId(userId),
        revokedAt: null,
      },
      { $set: { revokedAt: now } },
      sessionOptions(session),
    );
    return result.matchedCount > 0;
  };
}

function listActiveGrants(session: MongoSession) {
  return async (userId: string): Promise<readonly GrantRecord[]> => {
    const grants = await OAuthGrant.find({
      userId: new Types.ObjectId(userId),
      revokedAt: null,
    })
      .session(session)
      .sort({ createdAt: -1 })
      .lean<OAuthGrantDocument[]>();
    return grants.map(toGrantRecord);
  };
}

export function createMongoOAuth(session: MongoSession): OAuthRepository {
  return {
    createClient: createClient(session),
    findClient: findClient(session),
    createCode: createCode(session),
    consumeCode: consumeCode(session),
    createGrant: createGrant(session),
    findGrantByRefresh: findGrantByRefresh(session),
    rotateRefresh: rotateRefresh(session),
    revokeGrant: revokeGrant(session),
    revokeGrantForUser: revokeGrantForUser(session),
    listActiveGrants: listActiveGrants(session),
  };
}
