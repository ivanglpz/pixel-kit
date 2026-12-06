import { isEntityId } from "@/domain/ids";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  addSeconds,
  AUTHORIZATION_CODE_TTL_SECONDS,
  buildRedirectUrl,
  decideRefresh,
  formatScopes,
  matchesRegisteredRedirect,
  parseAuthorizeParams,
  parseClientRegistration,
  REFRESH_TOKEN_TTL_SECONDS,
  secondsUntil,
  toConsentScopes,
  type AuthorizeParams,
  type ConnectionSummary,
  type ConsentOrganization,
  type RawParams,
} from "@/domain/mcp-oauth";
import {
  createAccessToken,
  hashAccessToken,
  maskToken,
} from "./accessTokenCodec";
import {
  createAuthorizationCode,
  createClientId,
  createRefreshToken,
  hashSecret,
  isAuthorizationCode,
  isRefreshToken,
  verifyPkce,
} from "./oauthCodec";
import { logOAuthStep } from "./oauthLog";
import { findMembership } from "./organizationMembers";
import { listUserOrganizations } from "./organizations";
import { getDatabase } from "./ports/database";
import type { GrantRecord, OAuthClientRecord } from "./ports/records";
import type { Repositories } from "./ports/repositories";

const MAX_REVOKE_TOKEN_LENGTH = 200;

export type RegisterOutcome =
  | { readonly kind: "ok"; readonly client: OAuthClientRecord }
  | { readonly kind: "invalid"; readonly description: string };

export async function registerClient(body: unknown): Promise<RegisterOutcome> {
  const parsed = parseClientRegistration(body);
  if (parsed.kind === "invalid") {
    logOAuthStep("register", { status: 400 });
    return parsed;
  }
  const client: OAuthClientRecord = {
    clientId: createClientId(),
    name: parsed.name,
    redirectUris: parsed.redirectUris,
  };
  const db = await getDatabase();
  await db.oauth.createClient(client);
  logOAuthStep("register", { status: 201 });
  return { kind: "ok", client };
}

export interface ConsentRequest {
  readonly params: AuthorizeParams;
  readonly clientName: string;
  readonly redirectHost: string;
  readonly organizations: readonly ConsentOrganization[];
}

export type AuthorizeContext =
  | { readonly kind: "consent"; readonly request: ConsentRequest }
  | { readonly kind: "client-error" }
  | { readonly kind: "redirect"; readonly url: string };

type ResolvedAuthorize =
  | {
      readonly kind: "ok";
      readonly params: AuthorizeParams;
      readonly client: OAuthClientRecord;
    }
  | { readonly kind: "client-error" }
  | { readonly kind: "redirect"; readonly url: string };

async function resolveAuthorize(
  raw: RawParams,
  origin: string,
): Promise<ResolvedAuthorize> {
  const parsed = parseAuthorizeParams(raw, origin);
  if (parsed.kind === "client-error") return { kind: "client-error" };
  const redirectUri = raw.redirect_uri;
  const clientId = raw.client_id;
  if (typeof redirectUri !== "string" || typeof clientId !== "string") {
    return { kind: "client-error" };
  }
  const db = await getDatabase();
  const client = await db.oauth.findClient(clientId);
  if (client === null) return { kind: "client-error" };
  if (!matchesRegisteredRedirect(client.redirectUris, redirectUri)) {
    return { kind: "client-error" };
  }
  if (parsed.kind === "redirect-error") {
    return {
      kind: "redirect",
      url: buildRedirectUrl(redirectUri, {
        error: parsed.error,
        error_description: parsed.description,
        state: parsed.state,
        iss: origin,
      }),
    };
  }
  return { kind: "ok", params: parsed.params, client };
}

export async function loadAuthorizeContext(
  userId: string,
  raw: RawParams,
  origin: string,
): Promise<AuthorizeContext> {
  const resolved = await resolveAuthorize(raw, origin);
  if (resolved.kind !== "ok") return resolved;
  const organizations = await listUserOrganizations(userId);
  return {
    kind: "consent",
    request: {
      params: resolved.params,
      clientName: resolved.client.name,
      redirectHost: new URL(resolved.params.redirectUri).host,
      organizations: organizations.map((organization) => ({
        id: organization._id,
        name: organization.name,
      })),
    },
  };
}

export interface ApproveInput {
  readonly raw: RawParams;
  readonly origin: string;
  readonly organizationId: string;
  readonly chosenScopes: readonly string[];
  readonly now: Date;
}

export type DecisionOutcome =
  | { readonly kind: "redirect"; readonly url: string }
  | { readonly kind: "client-error" }
  | { readonly kind: "organization-not-allowed" };

export async function approveAuthorization(
  userId: string,
  input: ApproveInput,
): Promise<DecisionOutcome> {
  const resolved = await resolveAuthorize(input.raw, input.origin);
  if (resolved.kind !== "ok") return resolved;
  if (!isEntityId(input.organizationId)) {
    return { kind: "organization-not-allowed" };
  }
  const membership = await findMembership(userId, input.organizationId);
  if (membership === null) return { kind: "organization-not-allowed" };
  const { params } = resolved;
  const scopes = toConsentScopes(params.scopes, input.chosenScopes);
  const code = createAuthorizationCode();
  const db = await getDatabase();
  await db.oauth.createCode({
    hash: hashSecret(code),
    clientId: params.clientId,
    userId,
    organizationId: input.organizationId,
    scopes,
    redirectUri: params.redirectUri,
    codeChallenge: params.codeChallenge,
    expiresAt: addSeconds(input.now, AUTHORIZATION_CODE_TTL_SECONDS),
  });
  return {
    kind: "redirect",
    url: buildRedirectUrl(params.redirectUri, {
      code,
      state: params.state,
      iss: input.origin,
    }),
  };
}

export async function denyAuthorization(
  raw: RawParams,
  origin: string,
): Promise<DecisionOutcome> {
  const resolved = await resolveAuthorize(raw, origin);
  if (resolved.kind === "client-error") return resolved;
  if (resolved.kind === "redirect") return resolved;
  return {
    kind: "redirect",
    url: buildRedirectUrl(resolved.params.redirectUri, {
      error: "access_denied",
      error_description: "The user denied the request.",
      state: resolved.params.state,
      iss: origin,
    }),
  };
}

export type TokenErrorCode =
  | "invalid_request"
  | "invalid_client"
  | "invalid_grant"
  | "unsupported_grant_type";

export interface TokenBody {
  readonly access_token: string;
  readonly token_type: "Bearer";
  readonly expires_in: number;
  readonly refresh_token: string;
  readonly scope: string;
}

export type TokenOutcome =
  | { readonly kind: "ok"; readonly body: TokenBody }
  | {
      readonly kind: "error";
      readonly error: TokenErrorCode;
      readonly description: string;
    };

function tokenError(error: TokenErrorCode, description: string): TokenOutcome {
  return { kind: "error", error, description };
}

const INVALID_GRANT = tokenError(
  "invalid_grant",
  "The grant is invalid, expired or already used.",
);

async function issueAccessToken(
  tx: Repositories,
  grant: GrantRecord,
  refreshToken: string,
  now: Date,
): Promise<TokenBody> {
  const accessToken = createAccessToken();
  const expiresAt = addSeconds(now, ACCESS_TOKEN_TTL_SECONDS);
  await tx.accessTokens.createForGrant({
    userId: grant.userId,
    grantId: grant.id,
    organizationId: grant.organizationId,
    scopes: grant.scopes,
    name: grant.clientName,
    hash: hashAccessToken(accessToken),
    prefix: maskToken(accessToken),
    expiresAt,
    issuedAt: now,
  });
  return {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: secondsUntil(expiresAt, now),
    refresh_token: refreshToken,
    scope: formatScopes(grant.scopes),
  };
}

type TokenForm = Readonly<Record<string, string | undefined>>;

const CODE_FIELDS = ["code", "code_verifier", "redirect_uri", "client_id"];

async function consumeMatchingCode(form: TokenForm, now: Date) {
  const { code, code_verifier: verifier, redirect_uri: redirectUri } = form;
  if (code === undefined || verifier === undefined) return null;
  if (!isAuthorizationCode(code)) return null;
  const db = await getDatabase();
  const stored = await db.oauth.consumeCode(hashSecret(code), now);
  if (stored === null) return null;
  const matches =
    stored.clientId === form.client_id &&
    stored.redirectUri === redirectUri &&
    verifyPkce(verifier, stored.codeChallenge);
  return matches ? stored : null;
}

async function exchangeCode(form: TokenForm, now: Date): Promise<TokenOutcome> {
  if (CODE_FIELDS.some((field) => form[field] === undefined)) {
    return tokenError(
      "invalid_request",
      "code, code_verifier, redirect_uri and client_id are required.",
    );
  }
  const stored = await consumeMatchingCode(form, now);
  if (stored === null) return INVALID_GRANT;
  const db = await getDatabase();
  const client = await db.oauth.findClient(stored.clientId);
  if (client === null) return tokenError("invalid_client", "Unknown client.");
  const refreshToken = createRefreshToken();
  const body = await db.transaction(async (tx) => {
    const grant = await tx.oauth.createGrant({
      userId: stored.userId,
      clientId: stored.clientId,
      clientName: client.name,
      organizationId: stored.organizationId,
      scopes: stored.scopes,
      refreshHash: hashSecret(refreshToken),
      refreshExpiresAt: addSeconds(now, REFRESH_TOKEN_TTL_SECONDS),
      createdAt: now,
    });
    return issueAccessToken(tx, grant, refreshToken, now);
  });
  return { kind: "ok", body };
}

async function revokeEverything(grantId: string, now: Date): Promise<void> {
  const db = await getDatabase();
  await db.transaction(async (tx) => {
    await tx.oauth.revokeGrant(grantId, now);
    await tx.accessTokens.revokeForGrant(grantId, now);
  });
}

async function rotateRefresh(
  presentedHash: string,
  now: Date,
): Promise<TokenOutcome> {
  const db = await getDatabase();
  const nextRefresh = createRefreshToken();
  const body = await db.transaction(async (tx) => {
    const rotated = await tx.oauth.rotateRefresh({
      presentedHash,
      nextHash: hashSecret(nextRefresh),
      nextExpiresAt: addSeconds(now, REFRESH_TOKEN_TTL_SECONDS),
      now,
    });
    return rotated === null
      ? null
      : issueAccessToken(tx, rotated, nextRefresh, now);
  });
  return body === null ? INVALID_GRANT : { kind: "ok", body };
}

async function refreshGrant(form: TokenForm, now: Date): Promise<TokenOutcome> {
  const presented = form.refresh_token;
  if (presented === undefined) {
    return tokenError("invalid_request", "refresh_token is required.");
  }
  if (!isRefreshToken(presented)) return INVALID_GRANT;
  const presentedHash = hashSecret(presented);
  const db = await getDatabase();
  const grant = await db.oauth.findGrantByRefresh(presentedHash);
  if (grant === null) return INVALID_GRANT;
  if (form.client_id !== undefined && form.client_id !== grant.clientId) {
    return INVALID_GRANT;
  }
  const decision = decideRefresh(
    {
      currentHash: grant.refreshHash,
      previousHash: grant.previousRefreshHash,
      expiresAt: grant.refreshExpiresAt,
      isRevoked: grant.revokedAt !== null,
    },
    presentedHash,
    now,
  );
  if (decision.kind === "reuse-detected") {
    await revokeEverything(grant.id, now);
    return INVALID_GRANT;
  }
  return decision.kind === "rotate"
    ? rotateRefresh(presentedHash, now)
    : INVALID_GRANT;
}

function dispatchToken(form: TokenForm, now: Date): Promise<TokenOutcome> {
  if (form.grant_type === "authorization_code") return exchangeCode(form, now);
  if (form.grant_type === "refresh_token") return refreshGrant(form, now);
  return Promise.resolve(
    tokenError(
      "unsupported_grant_type",
      "grant_type must be authorization_code or refresh_token.",
    ),
  );
}

export async function exchangeToken(
  form: TokenForm,
  now: Date,
): Promise<TokenOutcome> {
  const outcome = await dispatchToken(form, now);
  logOAuthStep(
    "token",
    outcome.kind === "ok"
      ? { status: 200 }
      : { status: 400, error: outcome.error },
  );
  return outcome;
}

export async function revokeOAuthToken(
  token: string,
  now: Date,
): Promise<void> {
  const db = await getDatabase();
  if (isRefreshToken(token)) {
    const grant = await db.oauth.findGrantByRefresh(hashSecret(token));
    if (grant !== null) await revokeEverything(grant.id, now);
    return;
  }
  if (token.length <= MAX_REVOKE_TOKEN_LENGTH) {
    await db.accessTokens.revokeByHash(hashAccessToken(token), now);
  }
}

export async function listConnections(
  userId: string,
): Promise<readonly ConnectionSummary[]> {
  const db = await getDatabase();
  const grants = await db.oauth.listActiveGrants(userId);
  const [usage, organizations] = await Promise.all([
    db.accessTokens.lastUsedByGrant(grants.map((grant) => grant.id)),
    listUserOrganizations(userId),
  ]);
  return grants.map((grant) => ({
    id: grant.id,
    clientName: grant.clientName,
    organizationId: grant.organizationId,
    organizationName:
      organizations.find(
        (organization) => organization._id === grant.organizationId,
      )?.name ?? null,
    scopes: grant.scopes,
    createdAt: grant.createdAt.toISOString(),
    lastUsedAt:
      usage
        .find((entry) => entry.grantId === grant.id)
        ?.lastUsedAt?.toISOString() ?? null,
  }));
}

export async function revokeConnection(
  userId: string,
  grantId: string,
  now: Date,
): Promise<boolean> {
  if (!isEntityId(grantId)) return false;
  const db = await getDatabase();
  return db.transaction(async (tx) => {
    const revoked = await tx.oauth.revokeGrantForUser(userId, grantId, now);
    if (revoked) await tx.accessTokens.revokeForGrant(grantId, now);
    return revoked;
  });
}
