import { DB_CONNECT } from "@/db/mongodb";
import { UserSchema } from "@/db/schemas/users";
import { createAccount } from "@/db/accountCreation";
import { signToken } from "@/db/userAccount";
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
  type OAuthAccountMatch,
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
import { randomBytes } from "node:crypto";
import type { NextApiRequest, NextApiResponse } from "next";

const PROVIDER_REQUEST_TIMEOUT_MS = 10_000;
const STATE_BYTES = 32;

interface TokenRequest {
  readonly code: string;
  readonly redirectUri: string;
  readonly config: OAuthClientConfig;
}

type SignInResult = { readonly event: AuthEventName; readonly token: string };

class OAuthFlowError extends Error {
  constructor(readonly code: OAuthErrorCode) {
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

async function findAccountMatch(
  filter: object,
): Promise<OAuthAccountMatch | null> {
  const user = await UserSchema.findOne(filter, {
    _id: 1,
    password: 1,
    oauthAccounts: 1,
  });
  if (!user) return null;
  return {
    userId: user._id.toString(),
    hasPassword: Boolean(user.password),
    linkedAccountCount: Array.isArray(user.oauthAccounts)
      ? user.oauthAccounts.length
      : 0,
  };
}

function linkUpdate(
  oauthAccount: { readonly provider: string; readonly providerUserId: string },
  clearPassword: boolean,
) {
  return {
    $addToSet: { oauthAccounts: oauthAccount },
    ...(clearPassword
      ? { $set: { password: null, passwordUpdatedAt: null } }
      : {}),
  };
}

export async function signInWithOAuth(
  identity: OAuthIdentity,
): Promise<SignInResult> {
  await DB_CONNECT();

  const oauthAccount = {
    provider: identity.provider,
    providerUserId: identity.providerUserId,
  };
  const [linkedUser, emailUser] = await Promise.all([
    findAccountMatch({ oauthAccounts: { $elemMatch: oauthAccount } }),
    findAccountMatch({ email: identity.email }),
  ]);
  const decision = decideOAuthAccount(linkedUser, emailUser);

  if (decision.kind === "create") {
    const user = await createAccount({
      email: identity.email,
      fullName: identity.fullName,
      password: null,
      photoUrl: identity.photoUrl,
      oauthAccount,
    });
    return { event: "signed_up", token: signToken(user) };
  }

  const user =
    decision.kind === "link"
      ? await UserSchema.findByIdAndUpdate(
          decision.userId,
          linkUpdate(oauthAccount, decision.clearPassword),
          { new: true },
        )
      : await UserSchema.findById(decision.userId);
  if (!user) throw new Error("The linked user no longer exists");
  return { event: "logged_in", token: signToken(user) };
}

function readCallbackUrl(req: NextApiRequest, provider: OAuthProvider) {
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

    const state = randomBytes(STATE_BYTES).toString("base64url");
    const next = readAuthNext(req.query[AUTH_NEXT_PARAM]);
    res.setHeader("Set-Cookie", [
      stateCookie(state, callback.secure, OAUTH_STATE_MAX_AGE_SECONDS),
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
        state,
      }),
    );
  };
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

    try {
      if (
        !isValidOAuthState(req.cookies[OAUTH_STATE_COOKIE], req.query.state)
      ) {
        throw new OAuthFlowError("state");
      }
      if (req.query.error !== undefined) {
        throw new OAuthFlowError("denied");
      }
      const code = req.query.code;
      if (typeof code !== "string" || code === "") {
        throw new OAuthFlowError("failed");
      }

      const identity = await IDENTITY_FETCHERS[provider]({
        code,
        redirectUri: callback.redirectUri,
        config,
      });
      if (identity === null) throw new OAuthFlowError("email");

      const result = await signInWithOAuth(identity);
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
      return res.redirect(302, next ?? buildHomeHref());
    } catch (error) {
      if (error instanceof OAuthFlowError) {
        return redirectToLogin(res, error.code, callback.secure, next);
      }
      console.error(`OAuth ${provider} sign-in failed:`, error);
      return redirectToLogin(res, "failed", callback.secure, next);
    }
  };
}
