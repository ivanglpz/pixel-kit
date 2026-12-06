export const MCP_SCOPES = ["mcp:read", "mcp:edit", "mcp:delete"] as const;
export type McpScope = (typeof MCP_SCOPES)[number];

export type ToolPermission = "read" | "edit" | "delete";

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
export const AUTHORIZATION_CODE_TTL_SECONDS = 10 * 60;

export const CLIENT_NAME_MAX_LENGTH = 100;
export const CLIENT_REDIRECT_URI_LIMIT = 5;
export const CLIENT_REDIRECT_URI_MAX_LENGTH = 512;
export const CLIENT_STATE_MAX_LENGTH = 2048;

export const MCP_RESOURCE_PATH = "/api/mcp";
export const OAUTH_AUTHORIZE_PATH = "/oauth/authorize";
export const OAUTH_AUTHORIZE_DECISION_PATH = "/api/oauth/authorize";
export const OAUTH_TOKEN_PATH = "/api/oauth/token";
export const OAUTH_REGISTER_PATH = "/api/oauth/register";
export const OAUTH_REVOKE_PATH = "/api/oauth/revoke";
export const PROTECTED_RESOURCE_METADATA_PATH =
  "/.well-known/oauth-protected-resource";
export const AUTHORIZATION_SERVER_METADATA_PATH =
  "/.well-known/oauth-authorization-server";
export const OPENAI_APPS_CHALLENGE_PATH = "/.well-known/openai-apps-challenge";

const MILLISECONDS_PER_SECOND = 1000;
const CODE_CHALLENGE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const CODE_VERIFIER_PATTERN = /^[A-Za-z0-9._~-]{43,128}$/;
const LOOPBACK_HOSTS: readonly string[] = ["localhost", "127.0.0.1", "[::1]"];
const CHATGPT_CALLBACK_PATTERN = /^\/connector\/oauth\/[A-Za-z0-9_-]+$/;

export const FIXED_REDIRECT_URIS: readonly string[] = [
  "https://claude.ai/api/mcp/auth_callback",
  "https://claude.com/api/mcp/auth_callback",
  "https://chatgpt.com/connector_platform_oauth_redirect",
  "https://platform.openai.com/apps-manage/oauth",
];

const PERMISSION_BY_ACCESS = {
  read: "read",
  write: "edit",
  destructive: "delete",
} as const satisfies Record<string, ToolPermission>;

export type ToolAccessLevel = keyof typeof PERMISSION_BY_ACCESS;

const SCOPE_BY_PERMISSION: Readonly<Record<ToolPermission, McpScope>> = {
  read: "mcp:read",
  edit: "mcp:edit",
  delete: "mcp:delete",
};

export function permissionForAccess(access: ToolAccessLevel): ToolPermission {
  return PERMISSION_BY_ACCESS[access];
}

export function scopeForPermission(permission: ToolPermission): McpScope {
  return SCOPE_BY_PERMISSION[permission];
}

function isMcpScope(value: string): value is McpScope {
  return MCP_SCOPES.some((scope) => scope === value);
}

export function normalizeScopes(scopes: readonly McpScope[]): McpScope[] {
  const wanted = new Set<McpScope>(scopes);
  if (wanted.size > 0) wanted.add("mcp:read");
  return MCP_SCOPES.filter((scope) => wanted.has(scope));
}

export type ScopeParse =
  | { readonly kind: "ok"; readonly scopes: readonly McpScope[] }
  | { readonly kind: "invalid"; readonly unknown: readonly string[] };

export function parseScopeParam(value: string | null): ScopeParse {
  if (value === null || value.trim() === "") {
    return { kind: "ok", scopes: [...MCP_SCOPES] };
  }
  const parts = value.split(/\s+/).filter((part) => part !== "");
  const unknown = parts.filter((part) => !isMcpScope(part));
  if (unknown.length > 0) return { kind: "invalid", unknown };
  return { kind: "ok", scopes: normalizeScopes(parts.filter(isMcpScope)) };
}

export function formatScopes(scopes: readonly McpScope[]): string {
  return normalizeScopes(scopes).join(" ");
}

export function readStoredScopes(values: readonly string[]): McpScope[] {
  return normalizeScopes(values.filter(isMcpScope));
}

export function hasPermission(
  scopes: readonly McpScope[],
  permission: ToolPermission,
): boolean {
  return scopes.includes(scopeForPermission(permission));
}

export function narrowScopes(
  requested: readonly McpScope[],
  allowed: readonly McpScope[],
): McpScope[] {
  return normalizeScopes(requested.filter((scope) => allowed.includes(scope)));
}

export function addSeconds(now: Date, seconds: number): Date {
  return new Date(now.getTime() + seconds * MILLISECONDS_PER_SECOND);
}

export function isExpired(expiresAt: Date, now: Date): boolean {
  return now.getTime() >= expiresAt.getTime();
}

export function secondsUntil(expiresAt: Date, now: Date): number {
  return Math.max(
    0,
    Math.floor((expiresAt.getTime() - now.getTime()) / MILLISECONDS_PER_SECOND),
  );
}

export type RefreshDecision =
  | { readonly kind: "rotate" }
  | { readonly kind: "reuse-detected" }
  | { readonly kind: "expired" }
  | { readonly kind: "invalid" };

export interface RefreshState {
  readonly currentHash: string;
  readonly previousHash: string | null;
  readonly expiresAt: Date;
  readonly isRevoked: boolean;
}

export function decideRefresh(
  state: RefreshState,
  presentedHash: string,
  now: Date,
): RefreshDecision {
  if (state.isRevoked) return { kind: "invalid" };
  if (state.previousHash !== null && state.previousHash === presentedHash) {
    return { kind: "reuse-detected" };
  }
  if (state.currentHash !== presentedHash) return { kind: "invalid" };
  if (isExpired(state.expiresAt, now)) return { kind: "expired" };
  return { kind: "rotate" };
}

export function isCodeChallenge(value: string): boolean {
  return CODE_CHALLENGE_PATTERN.test(value);
}

export function isCodeVerifier(value: string): boolean {
  return CODE_VERIFIER_PATTERN.test(value);
}

function parseUrl(value: string): URL | null {
  if (value.length > CLIENT_REDIRECT_URI_MAX_LENGTH) return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function isLoopbackRedirect(url: URL): boolean {
  return (
    url.protocol === "http:" &&
    LOOPBACK_HOSTS.includes(url.hostname) &&
    url.username === "" &&
    url.password === "" &&
    url.hash === ""
  );
}

function isChatGptCallback(url: URL): boolean {
  return (
    url.origin === "https://chatgpt.com" &&
    CHATGPT_CALLBACK_PATTERN.test(url.pathname) &&
    url.search === "" &&
    url.hash === ""
  );
}

export function isAllowedRedirectUri(value: string): boolean {
  if (FIXED_REDIRECT_URIS.includes(value)) return true;
  const url = parseUrl(value);
  if (url === null) return false;
  return isLoopbackRedirect(url) || isChatGptCallback(url);
}

export function redirectMatches(
  registered: string,
  requested: string,
): boolean {
  if (registered === requested) return true;
  const registeredUrl = parseUrl(registered);
  const requestedUrl = parseUrl(requested);
  if (registeredUrl === null || requestedUrl === null) return false;
  if (!isLoopbackRedirect(registeredUrl) || !isLoopbackRedirect(requestedUrl)) {
    return false;
  }
  return (
    registeredUrl.hostname === requestedUrl.hostname &&
    registeredUrl.pathname === requestedUrl.pathname &&
    registeredUrl.search === requestedUrl.search
  );
}

export function matchesRegisteredRedirect(
  registered: readonly string[],
  requested: string,
): boolean {
  return registered.some((uri) => redirectMatches(uri, requested));
}

export type ClientRegistrationParse =
  | {
      readonly kind: "ok";
      readonly name: string;
      readonly redirectUris: readonly string[];
    }
  | { readonly kind: "invalid"; readonly description: string };

function readRedirectUris(value: unknown): readonly string[] | null {
  if (!Array.isArray(value)) return null;
  const uris: unknown[] = value;
  if (uris.length === 0 || uris.length > CLIENT_REDIRECT_URI_LIMIT) return null;
  const strings = uris.filter((uri) => typeof uri === "string");
  return strings.length === uris.length ? strings : null;
}

function readClientName(value: unknown): string {
  if (typeof value !== "string") return "MCP client";
  const trimmed = value.trim().slice(0, CLIENT_NAME_MAX_LENGTH);
  return trimmed === "" ? "MCP client" : trimmed;
}

export function parseClientRegistration(
  body: unknown,
): ClientRegistrationParse {
  if (typeof body !== "object" || body === null) {
    return { kind: "invalid", description: "The body must be a JSON object." };
  }
  const redirectUris = readRedirectUris(
    "redirect_uris" in body ? body.redirect_uris : null,
  );
  if (redirectUris === null) {
    return {
      kind: "invalid",
      description: `redirect_uris must list 1 to ${CLIENT_REDIRECT_URI_LIMIT} URIs.`,
    };
  }
  const rejected = redirectUris.find((uri) => !isAllowedRedirectUri(uri));
  if (rejected !== undefined) {
    return {
      kind: "invalid",
      description: `The redirect URI ${rejected} is not allowed.`,
    };
  }
  return {
    kind: "ok",
    name: readClientName("client_name" in body ? body.client_name : null),
    redirectUris: [...new Set(redirectUris)],
  };
}

export type AuthorizeErrorCode =
  | "invalid_request"
  | "unsupported_response_type"
  | "invalid_scope"
  | "invalid_target";

export interface AuthorizeParams {
  readonly clientId: string;
  readonly redirectUri: string;
  readonly codeChallenge: string;
  readonly scopes: readonly McpScope[];
  readonly state: string | null;
  readonly resource: string | null;
}

export type AuthorizeParse =
  | { readonly kind: "ok"; readonly params: AuthorizeParams }
  | {
      readonly kind: "client-error";
      readonly reason: "invalid_client" | "invalid_redirect_uri";
    }
  | {
      readonly kind: "redirect-error";
      readonly error: AuthorizeErrorCode;
      readonly description: string;
      readonly state: string | null;
    };

export type RawParams = Readonly<Record<string, string | null | undefined>>;

function readParam(raw: RawParams, key: string): string | null {
  const value = raw[key];
  return typeof value === "string" && value !== "" ? value : null;
}

export function canonicalResource(origin: string): string {
  return `${origin}${MCP_RESOURCE_PATH}`;
}

export function isValidResource(resource: string, origin: string): boolean {
  const normalized = resource.replace(/\/+$/, "");
  return normalized === origin || normalized === canonicalResource(origin);
}

function redirectError(
  error: AuthorizeErrorCode,
  description: string,
  state: string | null,
): AuthorizeParse {
  return { kind: "redirect-error", error, description, state };
}

interface FieldError {
  readonly kind: "error";
  readonly error: AuthorizeErrorCode;
  readonly description: string;
}

type AuthorizeFields =
  | {
      readonly kind: "ok";
      readonly codeChallenge: string;
      readonly scopes: readonly McpScope[];
      readonly resource: string | null;
    }
  | FieldError;

function fieldError(
  error: AuthorizeErrorCode,
  description: string,
): FieldError {
  return { kind: "error", error, description };
}

function readAuthorizeFields(raw: RawParams, origin: string): AuthorizeFields {
  if (readParam(raw, "response_type") !== "code") {
    return fieldError(
      "unsupported_response_type",
      "response_type must be code.",
    );
  }
  const codeChallenge = readParam(raw, "code_challenge");
  if (codeChallenge === null || !isCodeChallenge(codeChallenge)) {
    return fieldError(
      "invalid_request",
      "code_challenge is required (PKCE S256).",
    );
  }
  if (readParam(raw, "code_challenge_method") !== "S256") {
    return fieldError("invalid_request", "code_challenge_method must be S256.");
  }
  const scope = parseScopeParam(readParam(raw, "scope"));
  if (scope.kind === "invalid") {
    return fieldError(
      "invalid_scope",
      `Unknown scope: ${scope.unknown.join(" ")}.`,
    );
  }
  const resource = readParam(raw, "resource");
  if (resource !== null && !isValidResource(resource, origin)) {
    return fieldError(
      "invalid_target",
      "resource must be the pixel-kit MCP server.",
    );
  }
  return { kind: "ok", codeChallenge, scopes: scope.scopes, resource };
}

function readClientIdentity(raw: RawParams) {
  const clientId = readParam(raw, "client_id");
  const redirectUri = readParam(raw, "redirect_uri");
  if (clientId === null) {
    return { kind: "client-error", reason: "invalid_client" } as const;
  }
  if (redirectUri === null || !isAllowedRedirectUri(redirectUri)) {
    return { kind: "client-error", reason: "invalid_redirect_uri" } as const;
  }
  return { kind: "ok", clientId, redirectUri } as const;
}

export function parseAuthorizeParams(
  raw: RawParams,
  origin: string,
): AuthorizeParse {
  const identity = readClientIdentity(raw);
  if (identity.kind === "client-error") return identity;
  const rawState = readParam(raw, "state");
  if (rawState !== null && rawState.length > CLIENT_STATE_MAX_LENGTH) {
    return redirectError("invalid_request", "state is too long.", null);
  }
  const fields = readAuthorizeFields(raw, origin);
  if (fields.kind === "error") {
    return redirectError(fields.error, fields.description, rawState);
  }
  return {
    kind: "ok",
    params: {
      clientId: identity.clientId,
      redirectUri: identity.redirectUri,
      codeChallenge: fields.codeChallenge,
      scopes: fields.scopes,
      state: rawState,
      resource: fields.resource,
    },
  };
}

export function buildRedirectUrl(
  redirectUri: string,
  params: Readonly<Record<string, string | null>>,
): string {
  const url = new URL(redirectUri);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null) url.searchParams.set(key, value);
  });
  return url.toString();
}

export interface ProtectedResourceMetadata {
  readonly resource: string;
  readonly authorization_servers: readonly string[];
  readonly scopes_supported: readonly McpScope[];
  readonly bearer_methods_supported: readonly string[];
  readonly resource_name: string;
}

export function buildProtectedResourceMetadata(
  origin: string,
): ProtectedResourceMetadata {
  return {
    resource: canonicalResource(origin),
    authorization_servers: [origin],
    scopes_supported: MCP_SCOPES,
    bearer_methods_supported: ["header"],
    resource_name: "pixel-kit",
  };
}

export interface AuthorizationServerMetadata {
  readonly issuer: string;
  readonly authorization_endpoint: string;
  readonly token_endpoint: string;
  readonly registration_endpoint: string;
  readonly revocation_endpoint: string;
  readonly scopes_supported: readonly McpScope[];
  readonly response_types_supported: readonly string[];
  readonly grant_types_supported: readonly string[];
  readonly code_challenge_methods_supported: readonly string[];
  readonly token_endpoint_auth_methods_supported: readonly string[];
  readonly revocation_endpoint_auth_methods_supported: readonly string[];
  readonly authorization_response_iss_parameter_supported: boolean;
}

export function buildAuthorizationServerMetadata(
  origin: string,
): AuthorizationServerMetadata {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}${OAUTH_AUTHORIZE_PATH}`,
    token_endpoint: `${origin}${OAUTH_TOKEN_PATH}`,
    registration_endpoint: `${origin}${OAUTH_REGISTER_PATH}`,
    revocation_endpoint: `${origin}${OAUTH_REVOKE_PATH}`,
    scopes_supported: MCP_SCOPES,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    revocation_endpoint_auth_methods_supported: ["none"],
    authorization_response_iss_parameter_supported: true,
  };
}

export interface OAuth2SecurityScheme {
  readonly type: "oauth2";
  readonly scopes: readonly McpScope[];
}

export function securitySchemesFor(
  permission: ToolPermission,
): readonly OAuth2SecurityScheme[] {
  return [{ type: "oauth2", scopes: [scopeForPermission(permission)] }];
}

export interface AuthChallenge {
  readonly error: "invalid_token";
  readonly description: string;
}

export const MISSING_TOKEN_CHALLENGE: AuthChallenge = {
  error: "invalid_token",
  description: "Connect your pixel-kit account to use this tool.",
};

export function resourceMetadataUrl(origin: string): string {
  return `${origin}${PROTECTED_RESOURCE_METADATA_PATH}${MCP_RESOURCE_PATH}`;
}

export function buildWwwAuthenticate(
  origin: string,
  challenge: AuthChallenge | null = null,
): string {
  const base = `Bearer realm="pixel-kit", resource_metadata="${resourceMetadataUrl(origin)}"`;
  if (challenge === null) return base;
  const description = challenge.description.replaceAll('"', "'");
  return `${base}, error="${challenge.error}", error_description="${description}"`;
}

export interface ConnectionSummary {
  readonly id: string;
  readonly clientName: string;
  readonly organizationId: string;
  readonly organizationName: string | null;
  readonly scopes: readonly McpScope[];
  readonly createdAt: string;
  readonly lastUsedAt: string | null;
}

export interface ConsentOrganization {
  readonly id: string;
  readonly name: string;
}

export function toConsentScopes(
  requested: readonly McpScope[],
  chosen: readonly string[],
): McpScope[] {
  return narrowScopes(requested, readStoredScopes(chosen));
}

export type TokenBinding =
  | { readonly kind: "manual" }
  | {
      readonly kind: "grant";
      readonly organizationId: string;
      readonly scopes: readonly McpScope[];
    };

export interface TokenReach {
  readonly organizationId: string | null;
  readonly scopes: readonly McpScope[];
}

export function reachOfBinding(binding: TokenBinding): TokenReach {
  if (binding.kind === "manual") {
    return { organizationId: null, scopes: MCP_SCOPES };
  }
  return { organizationId: binding.organizationId, scopes: binding.scopes };
}
