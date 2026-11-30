import { createAccount } from "@/db/accountCreation";
import { readSessionUserId, withAuth } from "@/db/middleware/auth";
import { DB_CONNECT } from "@/db/mongodb";
import {
  connectOAuthAccount,
  fillOAuthAccountEmail,
  findAccountMatch,
  linkOAuthAccount,
  type StoredOAuthAccount,
} from "@/db/oauthAccounts";
import { UserSchema } from "@/db/schemas/users";
import type { TokenUser } from "@/db/userAccount";
import {
  ACCOUNT_LINK_COOKIE,
  ACCOUNT_LINK_MAX_AGE_SECONDS,
  decideOAuthConnect,
  encodeAccountLinkResult,
  parseOAuthStatePayload,
  resolveCallbackIntent,
  toConnectReturnPath,
  type AccountLinkResult,
  type OAuthIntent,
  type OAuthStatePayload,
} from "@/utils/accountLinking";
import {
  AUTH_EVENT_COOKIE,
  AUTH_EVENT_MAX_AGE_SECONDS,
  buildAuthorizeUrl,
  callbackPath,
  decideOAuthAccount,
  encodeAuthEvent,
  isValidOAuthState,
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_MAX_AGE_SECONDS,
  pickGithubEmail,
  readOAuthConfig,
  requestOrigin,
  serializeCookie,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  toGithubIdentity,
  toGoogleIdentity,
  type AuthEventName,
  type OAuthClientConfig,
  type OAuthErrorCode,
  type OAuthIdentity,
  type OAuthProvider,
} from "@/utils/oauth";
import { buildHomeHref } from "@/utils/organizationRoutes";
import {
  AUTH_NEXT_PARAM,
  OAUTH_NEXT_COOKIE,
  oauthErrorPath,
  readAuthNext,
} from "@/utils/remix";
import jwt, { JsonWebTokenError } from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import type { NextApiRequest, NextApiResponse } from "next";

const PROVIDER_REQUEST_TIMEOUT_MS = 10_000;
const STATE_BYTES = 32;
const STATE_AUDIENCE = "oauth-state";
const STATE_COOKIE_MAX_AGE_SECONDS = 3_600;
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

interface CallbackUrl {
  readonly redirectUri: string;
  readonly secure: boolean;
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

function signSessionToken(user: TokenUser): string {
  return jwt.sign(
    {
      email: user.email,
      fullName: user.fullName,
      userId: user._id.toString(),
    },
    process.env.JWT_SECRET!,
    { expiresIn: SESSION_MAX_AGE_SECONDS },
  );
}

function signOAuthState(payload: OAuthStatePayload): string {
  return jwt.sign({ ...payload }, process.env.JWT_SECRET!, {
    audience: STATE_AUDIENCE,
    expiresIn: OAUTH_STATE_MAX_AGE_SECONDS,
  });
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
    const decoded = jwt.verify(token, process.env.JWT_SECRET!, {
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

function toStoredAccount(identity: OAuthIdentity): StoredOAuthAccount {
  return {
    provider: identity.provider,
    providerUserId: identity.providerUserId,
    email: identity.email,
  };
}

function identityFilter(account: StoredOAuthAccount) {
  return {
    oauthAccounts: {
      $elemMatch: {
        provider: account.provider,
        providerUserId: account.providerUserId,
      },
    },
  };
}

function signedIn(event: AuthEventName, user: TokenUser): SignInResult {
  return { kind: "signed-in", event, token: signSessionToken(user) };
}

async function signInWithOAuth(identity: OAuthIdentity): Promise<SignInResult> {
  await DB_CONNECT();

  const account = toStoredAccount(identity);
  const [linkedUser, emailUser] = await Promise.all([
    findAccountMatch(identityFilter(account)),
    findAccountMatch({ email: identity.email }),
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
      await fillOAuthAccountEmail(decision.userId, account);
      const user = await UserSchema.findById(decision.userId);
      if (!user) throw new Error("The linked user no longer exists");
      return signedIn("logged_in", user);
    }
    case "link": {
      const linked = await linkOAuthAccount(decision.userId, account);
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
  await DB_CONNECT();

  const account = toStoredAccount(identity);
  const [sessionUser, linkedUser] = await Promise.all([
    findAccountMatch({ _id: target.userId }),
    findAccountMatch(identityFilter(account)),
  ]);
  if (sessionUser === null)
    return { kind: "failed", provider, reason: "failed" };

  const decision = decideOAuthConnect(provider, sessionUser, linkedUser);
  switch (decision.kind) {
    case "rejected":
      return { kind: "failed", provider, reason: decision.reason };
    case "already-connected":
      await fillOAuthAccountEmail(decision.userId, account);
      return { kind: "connected", provider };
    case "link": {
      const linked = await connectOAuthAccount(target, account);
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

function readCallbackUrl(
  req: NextApiRequest,
  provider: OAuthProvider,
): CallbackUrl | null {
  const origin = requestOrigin(req.headers);
  if (origin === null) return null;
  return {
    redirectUri: `${origin}${callbackPath(provider)}`,
    secure: origin.startsWith("https://"),
  };
}

function stateCookie(value: string, secure: boolean, maxAge: number): string {
  return serializeCookie(OAUTH_STATE_COOKIE, value, {
    path: "/api/auth",
    maxAge,
    httpOnly: true,
    secure,
  });
}

function nextCookie(value: string, secure: boolean, maxAge: number): string {
  return serializeCookie(OAUTH_NEXT_COOKIE, value, {
    path: "/api/auth",
    maxAge,
    httpOnly: true,
    secure,
  });
}

function createStateCookie(
  provider: OAuthProvider,
  intent: OAuthIntent,
  secure: boolean,
) {
  const nonce = randomBytes(STATE_BYTES).toString("base64url");
  const token = signOAuthState({ nonce, provider, intent });
  return {
    nonce,
    cookie: stateCookie(token, secure, STATE_COOKIE_MAX_AGE_SECONDS),
  };
}

function redirectToLogin(
  res: NextApiResponse,
  code: OAuthErrorCode,
  secure: boolean,
  next: string | null,
): void {
  res.setHeader("Set-Cookie", [
    stateCookie("", secure, 0),
    nextCookie("", secure, 0),
  ]);
  res.redirect(302, oauthErrorPath(code, next));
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

async function finishLogin(
  flow: CallbackFlow,
  next: string | null,
): Promise<void> {
  const { res, provider, callback } = flow;
  try {
    const identity = await readIdentity(flow);
    const result = await signInWithOAuth(identity);
    if (result.kind === "rejected") {
      return redirectToLogin(res, result.code, callback.secure, next);
    }
    res.setHeader("Set-Cookie", [
      stateCookie("", callback.secure, 0),
      nextCookie("", callback.secure, 0),
      serializeCookie(SESSION_COOKIE, result.token, {
        path: "/",
        maxAge: SESSION_MAX_AGE_SECONDS,
        httpOnly: false,
        secure: callback.secure,
      }),
      serializeCookie(
        AUTH_EVENT_COOKIE,
        encodeAuthEvent({ event: result.event, method: provider }),
        {
          path: "/",
          maxAge: AUTH_EVENT_MAX_AGE_SECONDS,
          httpOnly: false,
          secure: callback.secure,
        },
      ),
    ]);
    res.redirect(302, next ?? buildHomeHref());
  } catch (error) {
    return redirectToLogin(
      res,
      toFlowErrorCode(error, provider),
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

export function startOAuthHandler(provider: OAuthProvider) {
  return function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== "GET") {
      return res.status(405).json({ error: "Method not allowed" });
    }
    const config = readOAuthConfig(provider, process.env);
    if (config === null) {
      return res.status(404).json({ error: "Provider not configured" });
    }
    const callback = readCallbackUrl(req, provider);
    if (callback === null) {
      return res.status(400).json({ error: "Missing host" });
    }

    const state = createStateCookie(
      provider,
      { kind: "login" },
      callback.secure,
    );
    const next = readAuthNext(req.query[AUTH_NEXT_PARAM]);
    res.setHeader("Set-Cookie", [
      state.cookie,
      next === null
        ? nextCookie("", callback.secure, 0)
        : nextCookie(next, callback.secure, OAUTH_STATE_MAX_AGE_SECONDS),
    ]);
    res.setHeader("Cache-Control", "no-store");
    return res.redirect(
      302,
      buildAuthorizeUrl(provider, {
        clientId: config.clientId,
        redirectUri: callback.redirectUri,
        state: state.nonce,
      }),
    );
  };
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
      const config = readOAuthConfig(provider, process.env);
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

export function finishOAuthHandler(provider: OAuthProvider) {
  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== "GET") {
      return res.status(405).json({ error: "Method not allowed" });
    }
    const config = readOAuthConfig(provider, process.env);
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
      return redirectToLogin(res, "state", callback.secure, next);
    }

    const flow: CallbackFlow = {
      req,
      res,
      provider,
      config,
      callback,
      isStateValid: state.isValid,
    };
    const intent = resolveCallbackIntent(
      state.payload.intent,
      readSessionUserId(req),
    );
    switch (intent.kind) {
      case "login":
        return finishLogin(flow, next);
      case "connect":
        return finishConnect(flow, intent);
      case "session-mismatch":
        return redirectToApp(res, callback.secure, intent.returnPath, {
          kind: "failed",
          provider,
          reason: "session-mismatch",
        });
    }
  };
}
