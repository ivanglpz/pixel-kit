import type { NextConfig } from "next";
import { DEFAULT_LOCALE, LOCALES } from "./src/i18n/config";
import { LEGACY_DOCS_REDIRECTS } from "./src/config/legacy-redirects";
import { SECURITY_TXT_PATH, SECURITY_TXT_ROUTE } from "./src/config/trust";
import {
  buildAnalyticsRewrites,
  resolvePosthogRegion,
} from "./src/utils/analytics";

const HSTS_MAX_AGE_SECONDS = 63072000;

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains`,
  },
];

const WELL_KNOWN_REWRITES = [
  {
    source: "/.well-known/oauth-protected-resource/:path*",
    destination: "/api/oauth/metadata/protected-resource",
    locale: false as const,
  },
  {
    source: "/.well-known/oauth-protected-resource",
    destination: "/api/oauth/metadata/protected-resource",
    locale: false as const,
  },
  {
    source: "/.well-known/oauth-authorization-server/:path*",
    destination: "/api/oauth/metadata/authorization-server",
    locale: false as const,
  },
  {
    source: "/.well-known/oauth-authorization-server",
    destination: "/api/oauth/metadata/authorization-server",
    locale: false as const,
  },
  {
    source: "/.well-known/openai-apps-challenge",
    destination: "/api/oauth/metadata/openai-apps-challenge",
    locale: false as const,
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  reactCompiler: true,
  experimental: {
    turbopackRustReactCompiler: true,
  },
  serverExternalPackages: ["@napi-rs/canvas"],
  outputFileTracingIncludes: {
    "/api/mcp": ["./public/fonts/**"],
    "/api/og/project/[id]": ["./public/fonts/inter/**"],
    "/api/og/organization/[slug]": ["./public/fonts/inter/**"],
    "/api/og/site": ["./public/fonts/inter/**", "./public/showcase/**"],
  },
  poweredByHeader: false,
  typedRoutes: true,
  i18n: { locales: [...LOCALES], defaultLocale: DEFAULT_LOCALE },
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
  skipTrailingSlashRedirect: true,
  redirects: async () => [...LEGACY_DOCS_REDIRECTS],
  rewrites: async () => [
    ...WELL_KNOWN_REWRITES,
    { source: SECURITY_TXT_PATH, destination: SECURITY_TXT_ROUTE },
    ...((process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN ?? "").trim().length > 0
      ? buildAnalyticsRewrites(
          resolvePosthogRegion(process.env.NEXT_PUBLIC_POSTHOG_HOST),
        )
      : []),
  ],
};

export default nextConfig;
