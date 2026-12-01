export const ANALYTICS_PROXY_PATH = "/ingest";

export const ANALYTICS_NO_CAPTURE_CLASS = "ph-no-capture";

export const ANALYTICS_NO_RAGECLICK_CLASS = "ph-no-rageclick";

export const ANALYTICS_APP_NAME = "pixel-kit";

export const ANALYTICS_TEXT_ENTRY_SELECTORS = [
  "input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit])",
  "textarea",
] as const;

const POSTHOG_HOSTS = {
  us: {
    api: "https://us.i.posthog.com",
    assets: "https://us-assets.i.posthog.com",
    ui: "https://us.posthog.com",
  },
  eu: {
    api: "https://eu.i.posthog.com",
    assets: "https://eu-assets.i.posthog.com",
    ui: "https://eu.posthog.com",
  },
} as const;

export type PosthogRegion = keyof typeof POSTHOG_HOSTS;

export interface AnalyticsConfig {
  readonly token: string;
  readonly region: PosthogRegion;
}

const EU_HOST_PATTERN = /^https:\/\/eu(-assets)?\.(i\.)?posthog\.com\/?$/;

export function resolvePosthogRegion(host: string | undefined): PosthogRegion {
  if (host === undefined) return "us";
  return EU_HOST_PATTERN.test(host.trim().toLowerCase()) ? "eu" : "us";
}

export function posthogHosts(region: PosthogRegion) {
  return POSTHOG_HOSTS[region];
}

export function readAnalyticsConfig(env: {
  readonly token: string | undefined;
  readonly host: string | undefined;
  readonly nodeEnv: string | undefined;
}): AnalyticsConfig | null {
  if (env.nodeEnv !== "production") return null;
  if (env.token === undefined) return null;
  const token = env.token.trim();
  if (token.length === 0) return null;
  return { token, region: resolvePosthogRegion(env.host) };
}

export function buildAnalyticsRewrites(region: PosthogRegion) {
  const hosts = posthogHosts(region);
  return [
    {
      source: `${ANALYTICS_PROXY_PATH}/static/:path*`,
      destination: `${hosts.assets}/static/:path*`,
    },
    {
      source: `${ANALYTICS_PROXY_PATH}/array/:path*`,
      destination: `${hosts.assets}/array/:path*`,
    },
    {
      source: `${ANALYTICS_PROXY_PATH}/:path*`,
      destination: `${hosts.api}/:path*`,
    },
  ];
}
