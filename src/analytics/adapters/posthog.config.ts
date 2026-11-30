import type { ServiceEnv } from "@/config/services";
import { readAnalyticsConfig, type AnalyticsConfig } from "@/utils/analytics";

export function readPosthogConfig(env: ServiceEnv): AnalyticsConfig | null {
  return readAnalyticsConfig({
    token: env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
    host: env.NEXT_PUBLIC_POSTHOG_HOST,
    nodeEnv: env.NODE_ENV,
  });
}
