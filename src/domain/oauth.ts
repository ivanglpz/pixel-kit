export const OAUTH_PROVIDERS = ["google", "github"] as const;

export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

export const OAUTH_PROVIDER_LABELS: Readonly<Record<OAuthProvider, string>> = {
  google: "Google",
  github: "GitHub",
};

export type AuthMethod = OAuthProvider;

export type AuthEventName = "signed_up" | "logged_in";

export interface AuthEvent {
  readonly event: AuthEventName;
  readonly method: AuthMethod;
}

export const OAUTH_ERROR_CODES = [
  "state",
  "denied",
  "email",
  "provider-linked",
  "failed",
] as const;

export type OAuthErrorCode = (typeof OAUTH_ERROR_CODES)[number];

export const OAUTH_STATE_COOKIE = "oauthState";
export const OAUTH_NEXT_COOKIE = "oauthNext";
export const AUTH_EVENT_COOKIE = "authEvent";
export const SESSION_COOKIE = "accessToken";
export const OAUTH_STATE_MAX_AGE_SECONDS = 600;
export const AUTH_EVENT_MAX_AGE_SECONDS = 300;
export const SESSION_MAX_AGE_SECONDS = 86_400;

export interface OAuthClientConfig {
  readonly clientId: string;
  readonly clientSecret: string;
}

export interface OAuthIdentity {
  readonly provider: OAuthProvider;
  readonly providerUserId: string;
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
}

export interface OAuthAccountMatch {
  readonly userId: string;
  readonly connectedProviders: readonly OAuthProvider[];
}

export type OAuthAccountDecision =
  | { readonly kind: "login"; readonly userId: string }
  | { readonly kind: "link"; readonly userId: string }
  | { readonly kind: "conflict" }
  | { readonly kind: "create" };

type Env = Readonly<Record<string, string | undefined>>;

interface ProviderEndpoints {
  readonly authorizeUrl: string;
  readonly scope: string;
  readonly envPrefix: string;
  readonly extraParams: Readonly<Record<string, string>>;
}

const PROVIDER_ENDPOINTS: Readonly<Record<OAuthProvider, ProviderEndpoints>> = {
  google: {
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    scope: "openid email profile",
    envPrefix: "GOOGLE",
    extraParams: { response_type: "code", prompt: "select_account" },
  },
  github: {
    authorizeUrl: "https://github.com/login/oauth/authorize",
    scope: "read:user user:email",
    envPrefix: "GITHUB",
    extraParams: { allow_signup: "true" },
  },
};

const MAX_FULL_NAME_LENGTH = 80;

function readEnvValue(env: Env, key: string): string | null {
  const value = env[key]?.trim();
  return value ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function isOAuthProvider(value: unknown): value is OAuthProvider {
  return OAUTH_PROVIDERS.some((provider) => provider === value);
}

export function oauthVariableNames(
  provider: OAuthProvider,
): readonly [string, string] {
  const prefix = PROVIDER_ENDPOINTS[provider].envPrefix;
  return [`${prefix}_CLIENT_ID`, `${prefix}_CLIENT_SECRET`];
}

export function readOAuthConfig(
  provider: OAuthProvider,
  env: Env,
): OAuthClientConfig | null {
  const [clientIdName, clientSecretName] = oauthVariableNames(provider);
  const clientId = readEnvValue(env, clientIdName);
  const clientSecret = readEnvValue(env, clientSecretName);
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export function enabledOAuthProviders(env: Env): OAuthProvider[] {
  return OAUTH_PROVIDERS.filter(
    (provider) => readOAuthConfig(provider, env) !== null,
  );
}

export function buildAuthorizeUrl(
  provider: OAuthProvider,
  params: {
    readonly clientId: string;
    readonly redirectUri: string;
    readonly state: string;
  },
): string {
  const endpoints = PROVIDER_ENDPOINTS[provider];
  const query = new URLSearchParams({
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    scope: endpoints.scope,
    state: params.state,
    ...endpoints.extraParams,
  });
  return `${endpoints.authorizeUrl}?${query.toString()}`;
}

export function callbackPath(provider: OAuthProvider): string {
  return `/api/auth/${provider}/callback`;
}

export interface OriginHeaders {
  readonly host?: string | readonly string[] | undefined;
  readonly "x-forwarded-host"?: string | readonly string[] | undefined;
  readonly "x-forwarded-proto"?: string | readonly string[] | undefined;
}

export function requestOrigin(headers: OriginHeaders): string | null {
  const first = (value: string | readonly string[] | undefined) =>
    readString((Array.isArray(value) ? value[0] : value)?.split(",")[0]);
  const host = first(headers["x-forwarded-host"]) ?? first(headers.host);
  if (host === null) return null;
  const forwardedProto = first(headers["x-forwarded-proto"]);
  if (forwardedProto === "http" || forwardedProto === "https") {
    return `${forwardedProto}://${host}`;
  }
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  return `${isLocal ? "http" : "https"}://${host}`;
}

export function isValidOAuthState(
  expected: string | null | undefined,
  received: unknown,
): boolean {
  if (typeof expected !== "string" || typeof received !== "string") {
    return false;
  }
  if (expected.length < 16 || expected.length !== received.length) {
    return false;
  }
  const difference = Array.from(expected).reduce(
    (accumulated, character, index) =>
      accumulated | (character.charCodeAt(0) ^ received.charCodeAt(index)),
    0,
  );
  return difference === 0;
}

export function toOAuthErrorCode(value: unknown): OAuthErrorCode | null {
  return OAUTH_ERROR_CODES.find((code) => code === value) ?? null;
}

function toFullName(name: string | null, email: string): string {
  const fallback = email.split("@")[0] ?? email;
  return (name ?? fallback).slice(0, MAX_FULL_NAME_LENGTH);
}

export function toGoogleIdentity(profile: unknown): OAuthIdentity | null {
  if (!isRecord(profile)) return null;
  const providerUserId = readString(profile.sub);
  const email = readString(profile.email);
  if (providerUserId === null || email === null) return null;
  if (profile.email_verified !== true) return null;
  return {
    provider: "google",
    providerUserId,
    email: email.toLowerCase(),
    fullName: toFullName(readString(profile.name), email),
    photoUrl: readString(profile.picture),
  };
}

export function pickGithubEmail(emails: unknown): string | null {
  if (!Array.isArray(emails)) return null;
  const primary = emails.find(
    (entry) =>
      isRecord(entry) && entry.primary === true && entry.verified === true,
  );
  return isRecord(primary) ? readString(primary.email) : null;
}

export function toGithubIdentity(
  user: unknown,
  verifiedEmail: string | null,
): OAuthIdentity | null {
  if (!isRecord(user) || verifiedEmail === null) return null;
  const id = user.id;
  const providerUserId =
    typeof id === "number" && Number.isFinite(id) ? String(id) : readString(id);
  if (providerUserId === null) return null;
  return {
    provider: "github",
    providerUserId,
    email: verifiedEmail.toLowerCase(),
    fullName: toFullName(
      readString(user.name) ?? readString(user.login),
      verifiedEmail,
    ),
    photoUrl: readString(user.avatar_url),
  };
}

export function decideOAuthAccount(
  provider: OAuthProvider,
  linkedUser: OAuthAccountMatch | null,
  emailUser: OAuthAccountMatch | null,
): OAuthAccountDecision {
  if (linkedUser !== null) return { kind: "login", userId: linkedUser.userId };
  if (emailUser === null) return { kind: "create" };
  if (emailUser.connectedProviders.includes(provider)) {
    return { kind: "conflict" };
  }
  return { kind: "link", userId: emailUser.userId };
}

export function encodeAuthEvent(event: AuthEvent): string {
  return `${event.event}.${event.method}`;
}

export function parseAuthEvent(value: unknown): AuthEvent | null {
  if (typeof value !== "string") return null;
  const [event, method] = value.split(".");
  if (event !== "signed_up" && event !== "logged_in") return null;
  if (!isOAuthProvider(method)) return null;
  return { event, method };
}

export interface CookieOptions {
  readonly maxAge: number;
  readonly path: string;
  readonly httpOnly: boolean;
  readonly secure: boolean;
}

export function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  return [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${options.path}`,
    `Max-Age=${options.maxAge}`,
    "SameSite=Lax",
    ...(options.httpOnly ? ["HttpOnly"] : []),
    ...(options.secure ? ["Secure"] : []),
  ].join("; ");
}
