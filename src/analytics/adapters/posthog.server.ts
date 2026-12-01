import type {
  ServerAnalyticsEvent,
  ServerAnalyticsEventProperties,
} from "../events";
import {
  ANALYTICS_CAPTURE_TIMEOUT_MS,
  type AnalyticsServerAdapter,
} from "../types";
import { POSTHOG_CAPABILITIES } from "./posthogCapabilities";
import {
  ANALYTICS_APP_NAME,
  posthogHosts,
  type AnalyticsConfig,
} from "@/utils/analytics";
import { reportError } from "@/utils/report-error";

export interface PosthogServerCapture {
  readonly url: string;
  readonly body: {
    readonly api_key: string;
    readonly event: ServerAnalyticsEvent;
    readonly distinct_id: string;
    readonly timestamp: string;
    readonly properties: Readonly<Record<string, unknown>> & {
      readonly app: string;
      readonly $ip: string | null;
    };
  };
}

export interface PosthogServerDeps {
  readonly fetch: typeof fetch;
  readonly now: () => Date;
}

export function buildServerCapture(
  config: AnalyticsConfig,
  event: ServerAnalyticsEvent,
  distinctId: string,
  clientIp: string | null,
  properties: ServerAnalyticsEventProperties | null,
  now: Date,
): PosthogServerCapture {
  return {
    url: `${posthogHosts(config.region).api}/i/v0/e/`,
    body: {
      api_key: config.token,
      event,
      distinct_id: distinctId,
      timestamp: now.toISOString(),
      properties: { ...properties, app: ANALYTICS_APP_NAME, $ip: clientIp },
    },
  };
}

export function createPosthogServerAdapter(
  config: AnalyticsConfig,
  deps: PosthogServerDeps,
): AnalyticsServerAdapter {
  return {
    id: "posthog",
    capabilities: POSTHOG_CAPABILITIES,
    async capture(event, distinctId, clientIp, properties) {
      const capture = buildServerCapture(
        config,
        event,
        distinctId,
        clientIp,
        properties,
        deps.now(),
      );
      try {
        const response = await deps.fetch(capture.url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(capture.body),
          signal: AbortSignal.timeout(ANALYTICS_CAPTURE_TIMEOUT_MS),
        });
        if (!response.ok) {
          reportError(`Analytics capture failed (${response.status}):`, event);
        }
      } catch (error) {
        reportError("Analytics capture failed:", event, error);
      }
    },
  };
}
