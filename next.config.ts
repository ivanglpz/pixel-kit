import type { NextConfig } from "next";
import { DEFAULT_LOCALE, LOCALES } from "./src/i18n/config";
import { LEGACY_DOCS_REDIRECTS } from "./src/config/legacy-redirects";
import { securityHeaderRules } from "./src/config/security-headers";
import { WELL_KNOWN_REWRITES } from "./src/config/well-known";
import { SECURITY_TXT_PATH, SECURITY_TXT_ROUTE } from "./src/config/trust";
import {
  buildAnalyticsRewrites,
  resolvePosthogRegion,
} from "./src/utils/analytics";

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
  headers: async () => securityHeaderRules(),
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
