import { createAccount } from "@/db/accountCreation";
import { readSessionUserId, withAuth } from "@/db/middleware/auth";
import {
  createStateCookie,
  nextCookie,
  readCallbackUrl,
  STATE_AUDIENCE,
  stateCookie,
  type CallbackUrl,
} from "@/db/oauthStart";
import { logOAuthStep, pathOf } from "@/db/oauthLog";
import { getDatabase } from "@/db/ports/database";
import type { OAuthAccountRecord, UserRecord } from "@/db/ports/records";
import { toAccountMatch } from "@/db/userAccount";
import { readServiceEnv } from "@/config/services";
import {
  ACCOUNT_LINK_COOKIE,
  ACCOUNT_LINK_MAX_AGE_SECONDS,
  decideOAuthConnect,
  encodeAccountLinkResult,
  parseOAuthStatePayload,
  resolveCallbackIntent,
  type AccountLinkResult,
  type CallbackIntent,
  type OAuthIntent,
  type OAuthStatePayload,
} from "@/domain/account-linking";
import {
  AUTH_EVENT_COOKIE,
  AUTH_EVENT_MAX_AGE_SECONDS,
  buildAuthorizeUrl,
  decideOAuthAccount,
  encodeAuthEvent,
  isValidOAuthState,
  OAUTH_STATE_COOKIE,
  pickGithubEmail,
  readOAuthConfig,
  serializeCookie,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  toGithubIdentity,
  toGoogleIdentity,
  type AuthEvent,
  type AuthEventName,
  type OAuthClientConfig,
  type OAuthErrorCode,
  type OAuthIdentity,
  type OAuthProvider,
} from "@/domain/oauth";
import { toConnectReturnPath } from "@/config/routes";
import {
  OAUTH_NEXT_COOKIE,
  oauthErrorPath,
  readAuthNext,
  resolvePostLoginPath,
} from "@/domain/auth-next";
import jwt, { JsonWebTokenError } from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse, Route } from "next";
import { jwtSecret } from "@/config/env";

const PROVIDER_REQUEST_TIMEOUT_MS = 10_000;
const MILLISECONDS_PER_SECOND = 1_000;

interface TokenRequest {
  readonly code: string;
  readonly redirectUri: string;
  readonly config: OAuthClientConfig;
}

type IdentityErrorCode = Exclude<OAuthErrorCode, "provider-linked">;

type SignInResult =
  | {
      readonly kind: "signed-in";
      readonly event: AuthEventName;
      readonly token: string;
    }
  | { readonly kind: "rejected"; readonly code: OAuthErrorCode };

type ConnectTarget = Extract<OAuthIntent, { readonly kind: "connect" }>;

interface VerifiedState {
  readonly payload: OAuthStatePayload;
  readonly isValid: boolean;
}

interface CallbackFlow {
  readonly req: NextApiRequest;
  readonly res: NextApiResponse;
  readonly provider: OAuthProvider;
  readonly config: OAuthClientConfig;
  readonly callback: CallbackUrl;
  readonly isStateValid: boolean;
}

class OAuthFlowError extends Error {
  constructor(readonly code: IdentityErrorCode) {
    super(`OAuth flow failed: ${code}`);
  }
}

async function fetchJson(url: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(PROVIDER_REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }
  return response.json();
}

function readAccessToken(body: unknown): string {
  const token =
    typeof body === "object" && body !== null && "access_token" in body
      ? body.access_token
      : null;
  if (typeof token !== "string" || token === "") {
    throw new Error("The provider returned no access token");
  }
  return token;
}

async function fetchGoogleIdentity({
  code,
  redirectUri,
  config,
}: TokenRequest): Promise<OAuthIdentity | null> {
  const tokenBody = await fetchJson("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const profile = await fetchJson(
    "https://openidconnect.googleapis.com/v1/userinfo",
    { headers: { Authorization: `Bearer ${readAccessToken(tokenBody)}` } },
  );
  return toGoogleIdentity(profile);
}

async function fetchGithubIdentity({
  code,
  redirectUri,
  config,
}: TokenRequest): Promise<OAuthIdentity | null> {
  const tokenBody = await fetchJson(
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: redirectUri,
      }),
    },
  );
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${readAccessToken(tokenBody)}`,
    "User-Agent": "pixel-kit",
  };
  const [user, emails] = await Promise.all([
    fetchJson("https://api.github.com/user", { headers }),
    fetchJson("https://api.github.com/user/emails", { headers }),
  ]);
  return toGithubIdentity(user, pickGithubEmail(emails));
}

const IDENTITY_FETCHERS: Readonly<
  Record<
    OAuthProvider,
    (request: TokenRequest) => Promise<OAuthIdentity | null>
  >
> = {
  google: fetchGoogleIdentity,
  github: fetchGithubIdentity,
};

function signSessionToken(user: UserRecord): string {
  return jwt.sign(
    {
      email: user.email,
      fullName: user.fullName,
      userId: user.id,
    },
    jwtSecret(),
    { expiresIn: SESSION_MAX_AGE_SECONDS },
  );
}

function isExpired(decoded: unknown): boolean {
  const expiresAt =
    typeof decoded === "object" && decoded !== null && "exp" in decoded
      ? decoded.exp
      : null;
  return (
    typeof expiresAt !== "number" ||
    expiresAt * MILLISECONDS_PER_SECOND <= Date.now()
  );
}

function verifyOAuthState(
  token: unknown,
  receivedNonce: unknown,
  provider: OAuthProvider,
): VerifiedState | null {
  if (typeof token !== "string" || token === "") return null;
  try {
    const decoded = jwt.verify(token, jwtSecret(), {
      audience: STATE_AUDIENCE,
      ignoreExpiration: true,
    });
    const payload = parseOAuthStatePayload(decoded);
    if (payload === null || payload.provider !== provider) return null;
    return {
      payload,
      isValid:
        isValidOAuthState(payload.nonce, receivedNonce) && !isExpired(decoded),
    };
  } catch (error) {
    if (error instanceof JsonWebTokenError) return null;
    throw error;
  }
}

function toStoredAccount(identity: OAuthIdentity): OAuthAccountRecord {
  return {
    provider: identity.provider,
    providerUserId: identity.providerUserId,
    email: identity.email,
  };
}

function signedIn(event: AuthEventName, user: UserRecord): SignInResult {
  return { kind: "signed-in", event, token: signSessionToken(user) };
}

async function signInWithOAuth(identity: OAuthIdentity): Promise<SignInResult> {
  const db = await getDatabase();

  const account = toStoredAccount(identity);
  const [linkedUser, emailUser] = await Promise.all([
    db.users.findAccountByOAuth(account).then(toAccountMatch),
    db.users.findAccountByEmail(identity.email).then(toAccountMatch),
  ]);
  const decision = decideOAuthAccount(identity.provider, linkedUser, emailUser);

  switch (decision.kind) {
    case "create": {
      const user = await createAccount({
        email: identity.email,
        fullName: identity.fullName,
        photoUrl: identity.photoUrl,
        oauthAccount: account,
      });
      return signedIn("signed_up", user);
    }
    case "login": {
      await db.users.fillOAuthAccountEmail(decision.userId, account);
      const user = await db.users.findById(decision.userId);
      if (user === null) throw new Error("The linked user no longer exists");
      return signedIn("logged_in", user);
    }
    case "link": {
      const linked = await db.users.linkOAuthAccount(decision.userId, account);
      if (linked.kind === "linked") return signedIn("logged_in", linked.user);
      return {
        kind: "rejected",
        code:
          linked.kind === "provider-connected" ? "provider-linked" : "failed",
      };
    }
    case "conflict":
      return { kind: "rejected", code: "provider-linked" };
  }
}

async function connectIdentity(
  flow: CallbackFlow,
  target: ConnectTarget,
): Promise<AccountLinkResult> {
  const provider = flow.provider;
  const identity = await readIdentity(flow);
  const db = await getDatabase();

  const account = toStoredAccount(identity);
  const [sessionUser, linkedUser] = await Promise.all([
    db.users.findAccountById(target.userId).then(toAccountMatch),
    db.users.findAccountByOAuth(account).then(toAccountMatch),
  ]);
  if (sessionUser === null)
    return { kind: "failed", provider, reason: "failed" };

  const decision = decideOAuthConnect(provider, sessionUser, linkedUser);
  switch (decision.kind) {
    case "rejected":
      return { kind: "failed", provider, reason: decision.reason };
    case "already-connected":
      await db.users.fillOAuthAccountEmail(decision.userId, account);
      return { kind: "connected", provider };
    case "link": {
      const linked = await db.users.linkOAuthAccount(target.userId, account);
      switch (linked.kind) {
        case "linked":
          return { kind: "connected", provider };
        case "provider-connected":
        case "identity-taken":
          return { kind: "failed", provider, reason: linked.kind };
        case "not-found":
          return { kind: "failed", provider, reason: "failed" };
      }
    }
  }
}

function redirectToLogin(
  res: NextApiResponse,
  failure: { readonly code: OAuthErrorCode; readonly provider: OAuthProvider },
  secure: boolean,
  next: string | null,
): void {
  logOAuthStep("login-failed", {
    provider: failure.provider,
    error: failure.code,
    hasNext: next !== null,
  });
  res.setHeader("Set-Cookie", [
    stateCookie("", secure, 0),
    nextCookie("", secure, 0),
  ]);
  res.redirect(302, oauthErrorPath(failure.code, failure.provider, next));
}

function redirectToApp(
  res: NextApiResponse,
  secure: boolean,
  returnPath: string,
  result: AccountLinkResult,
): void {
  res.setHeader("Set-Cookie", [
    stateCookie("", secure, 0),
    nextCookie("", secure, 0),
    serializeCookie(ACCOUNT_LINK_COOKIE, encodeAccountLinkResult(result), {
      path: "/",
      maxAge: ACCOUNT_LINK_MAX_AGE_SECONDS,
      httpOnly: false,
      secure,
    }),
  ]);
  res.redirect(302, toConnectReturnPath(returnPath));
}

async function readIdentity(flow: CallbackFlow): Promise<OAuthIdentity> {
  if (!flow.isStateValid) throw new OAuthFlowError("state");
  if (flow.req.query.error !== undefined) throw new OAuthFlowError("denied");
  const code = flow.req.query.code;
  if (typeof code !== "string" || code === "") {
    throw new OAuthFlowError("failed");
  }
  const identity = await IDENTITY_FETCHERS[flow.provider]({
    code,
    redirectUri: flow.callback.redirectUri,
    config: flow.config,
  });
  if (identity === null) throw new OAuthFlowError("email");
  return identity;
}

function toFlowErrorCode(
  error: unknown,
  provider: OAuthProvider,
): IdentityErrorCode {
  if (error instanceof OAuthFlowError) return error.code;
  console.error(`OAuth ${provider} callback failed:`, error);
  return "failed";
}

function loginCookies(
  secure: boolean,
  token: string,
  authEvent: AuthEvent,
): readonly string[] {
  return [
    stateCookie("", secure, 0),
    nextCookie("", secure, 0),
    serializeCookie(SESSION_COOKIE, token, {
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
      httpOnly: false,
      secure,
    }),
    serializeCookie(AUTH_EVENT_COOKIE, encodeAuthEvent(authEvent), {
      path: "/",
      maxAge: AUTH_EVENT_MAX_AGE_SECONDS,
      httpOnly: false,
      secure,
    }),
  ];
}

async function finishLogin(
  flow: CallbackFlow,
  next: Route | null,
): Promise<void> {
  const { res, provider, callback } = flow;
  try {
    const identity = await readIdentity(flow);
    const result = await signInWithOAuth(identity);
    if (result.kind === "rejected") {
      return redirectToLogin(
        res,
        { code: result.code, provider },
        callback.secure,
        next,
      );
    }
    res.setHeader(
      "Set-Cookie",
      loginCookies(callback.secure, result.token, {
        event: result.event,
        method: provider,
      }),
    );
    const destination = resolvePostLoginPath(result.event, next);
    logOAuthStep("login-finish", {
      provider,
      event: result.event,
      hasNext: next !== null,
      destination: pathOf(destination),
    });
    res.redirect(302, destination);
  } catch (error) {
    return redirectToLogin(
      res,
      { code: toFlowErrorCode(error, provider), provider },
      callback.secure,
      next,
    );
  }
}

async function finishConnect(
  flow: CallbackFlow,
  target: ConnectTarget,
): Promise<void> {
  const result = await connectIdentity(flow, target).catch(
    (error: unknown): AccountLinkResult => ({
      kind: "failed",
      provider: flow.provider,
      reason: toFlowErrorCode(error, flow.provider),
    }),
  );
  return redirectToApp(
    flow.res,
    flow.callback.secure,
    target.returnPath,
    result,
  );
}

function readReturnPath(body: unknown): string {
  const returnPath =
    typeof body === "object" && body !== null && "returnPath" in body
      ? body.returnPath
      : null;
  return toConnectReturnPath(returnPath);
}

export function startOAuthConnectHandler(provider: OAuthProvider) {
  return withAuth<{ url: string } | { error: string }>(
    async function handler(req, res) {
      if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
      }
      const config = readOAuthConfig(provider, readServiceEnv());
      if (config === null) {
        return res.status(404).json({ error: "Provider not configured" });
      }
      const callback = readCallbackUrl(req, provider);
      if (callback === null) {
        return res.status(400).json({ error: "Missing host" });
      }

      const state = createStateCookie(
        provider,
        {
          kind: "connect",
          userId: req.userId,
          returnPath: readReturnPath(req.body),
        },
        callback.secure,
      );
      res.setHeader("Set-Cookie", [
        state.cookie,
        nextCookie("", callback.secure, 0),
      ]);
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json({
        url: buildAuthorizeUrl(provider, {
          clientId: config.clientId,
          redirectUri: callback.redirectUri,
          state: state.nonce,
        }),
      });
    },
  );
}

function routeCallback(
  flow: CallbackFlow,
  payloadIntent: OAuthIntent,
  next: Route | null,
) {
  const intent: CallbackIntent = resolveCallbackIntent(
    payloadIntent,
    readSessionUserId(flow.req),
  );
  switch (intent.kind) {
    case "login":
      return finishLogin(flow, next);
    case "connect":
      return finishConnect(flow, intent);
    case "session-mismatch":
      return redirectToApp(flow.res, flow.callback.secure, intent.returnPath, {
        kind: "failed",
        provider: flow.provider,
        reason: "session-mismatch",
      });
  }
}

export function finishOAuthHandler(provider: OAuthProvider) {
  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== "GET") {
      return res.status(405).json({ error: "Method not allowed" });
    }
    const config = readOAuthConfig(provider, readServiceEnv());
    if (config === null) {
      return res.status(404).json({ error: "Provider not configured" });
    }
    const callback = readCallbackUrl(req, provider);
    if (callback === null) {
      return res.status(400).json({ error: "Missing host" });
    }
    res.setHeader("Cache-Control", "no-store");
    const next = readAuthNext(req.cookies[OAUTH_NEXT_COOKIE]);

    const state = verifyOAuthState(
      req.cookies[OAUTH_STATE_COOKIE],
      req.query.state,
      provider,
    );
    if (state === null) {
      return redirectToLogin(
        res,
        { code: "state", provider },
        callback.secure,
        next,
      );
    }

    const flow: CallbackFlow = {
      req,
      res,
      provider,
      config,
      callback,
      isStateValid: state.isValid,
    };
    return routeCallback(flow, state.payload.intent, next);
  };
}
