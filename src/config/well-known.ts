import {
  AUTHORIZATION_SERVER_METADATA_PATH,
  OPENAI_APPS_CHALLENGE_PATH,
  PROTECTED_RESOURCE_METADATA_PATH,
} from "../domain/mcp-oauth";

const OPENID_CONFIGURATION_PATH = "/.well-known/openid-configuration";
const PROTECTED_RESOURCE_ROUTE = "/api/oauth/metadata/protected-resource";
const AUTHORIZATION_SERVER_ROUTE = "/api/oauth/metadata/authorization-server";
const OPENAI_APPS_CHALLENGE_ROUTE = "/api/oauth/metadata/openai-apps-challenge";

export interface WellKnownRewrite {
  readonly source: string;
  readonly destination: string;
}

const withSuffix = (path: string, destination: string): WellKnownRewrite[] => [
  { source: `${path}/:path*`, destination },
  { source: path, destination },
];

export const WELL_KNOWN_REWRITES: readonly WellKnownRewrite[] = [
  ...withSuffix(PROTECTED_RESOURCE_METADATA_PATH, PROTECTED_RESOURCE_ROUTE),
  ...withSuffix(AUTHORIZATION_SERVER_METADATA_PATH, AUTHORIZATION_SERVER_ROUTE),
  ...withSuffix(OPENID_CONFIGURATION_PATH, AUTHORIZATION_SERVER_ROUTE),
  {
    source: OPENAI_APPS_CHALLENGE_PATH,
    destination: OPENAI_APPS_CHALLENGE_ROUTE,
  },
];
