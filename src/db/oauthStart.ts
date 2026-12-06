import { readServiceEnv } from "@/config/services";
import { logOAuthStep } from "@/db/oauthLog";
import type { OAuthIntent, OAuthStatePayload } from "@/domain/account-linking";
import {
  buildAuthorizeUrl,
  callbackPath,
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_MAX_AGE_SECONDS,
  readOAuthConfig,
  requestOrigin,
  serializeCookie,
  type OAuthProvider,
} from "@/domain/oauth";
import {
  AUTH_NEXT_PARAM,
  OAUTH_NEXT_COOKIE,
  readAuthNext,
} from "@/domain/auth-next";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import type { NextApiRequest, NextApiResponse } from "next";
import { jwtSecret } from "@/config/env";

const STATE_BYTES = 32;
export const STATE_AUDIENCE = "oauth-state";
const STATE_COOKIE_MAX_AGE_SECONDS = 3_600;

export interface CallbackUrl {
  readonly redirectUri: string;
  readonly secure: boolean;
}

function signOAuthState(payload: OAuthStatePayload): string {
  return jwt.sign({ ...payload }, jwtSecret(), {
    audience: STATE_AUDIENCE,
    expiresIn: OAUTH_STATE_MAX_AGE_SECONDS,
  });
}

export function readCallbackUrl(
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

export function stateCookie(
  value: string,
  secure: boolean,
  maxAge: number,
): string {
  return serializeCookie(OAUTH_STATE_COOKIE, value, {
    path: "/api/auth",
    maxAge,
    httpOnly: true,
    secure,
  });
}

export function nextCookie(
  value: string,
  secure: boolean,
  maxAge: number,
): string {
  return serializeCookie(OAUTH_NEXT_COOKIE, value, {
    path: "/api/auth",
    maxAge,
    httpOnly: true,
    secure,
  });
}

export function createStateCookie(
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

export function startOAuthHandler(provider: OAuthProvider) {
  return function handler(req: NextApiRequest, res: NextApiResponse) {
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

    const state = createStateCookie(
      provider,
      { kind: "login" },
      callback.secure,
    );
    const next = readAuthNext(req.query[AUTH_NEXT_PARAM]);
    logOAuthStep("login-start", { provider, nextStored: next !== null });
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
