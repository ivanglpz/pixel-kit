export const ANALYTICS_PROXY_PATH = "/ingest";

export const ANALYTICS_NO_CAPTURE_CLASS = "ph-no-capture";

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
  readonly key: string;
  readonly region: PosthogRegion;
}

export function resolvePosthogRegion(value: string | undefined): PosthogRegion {
  return value?.trim().toLowerCase() === "eu" ? "eu" : "us";
}

export function posthogHosts(region: PosthogRegion) {
  return POSTHOG_HOSTS[region];
}

export function readAnalyticsConfig(env: {
  readonly key: string | undefined;
  readonly region: string | undefined;
}): AnalyticsConfig | null {
  if (env.key === undefined) return null;
  const key = env.key.trim();
  if (key.length === 0) return null;
  return { key, region: resolvePosthogRegion(env.region) };
}

export function buildAnalyticsRewrites(region: PosthogRegion) {
  const hosts = posthogHosts(region);
  return [
    {
      source: `${ANALYTICS_PROXY_PATH}/static/:path*`,
      destination: `${hosts.assets}/static/:path*`,
      locale: false as const,
    },
    {
      source: `${ANALYTICS_PROXY_PATH}/array/:path*`,
      destination: `${hosts.assets}/array/:path*`,
      locale: false as const,
    },
    {
      source: `${ANALYTICS_PROXY_PATH}/:path*`,
      destination: `${hosts.api}/:path*`,
      locale: false as const,
    },
  ];
}
