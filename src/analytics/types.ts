import type {
  AnalyticsEvent,
  AnalyticsEventProperties,
  ServerAnalyticsEvent,
  ServerAnalyticsEventProperties,
} from "./events";

export const ANALYTICS_PROVIDER_IDS = ["posthog", "ga4"] as const;
export type AnalyticsProviderId = (typeof ANALYTICS_PROVIDER_IDS)[number];

export interface AnalyticsCapabilities {
  readonly track: boolean;
  readonly identify: boolean;
  readonly reset: boolean;
  readonly pageview: boolean;
  readonly sessionRecording: boolean;
  readonly serverCapture: boolean;
}

export type AnalyticsCapability = keyof AnalyticsCapabilities;

export interface AnalyticsClientAdapter {
  readonly id: AnalyticsProviderId;
  readonly capabilities: AnalyticsCapabilities;
  init(): void;
  track(
    event: AnalyticsEvent,
    properties: AnalyticsEventProperties | null,
  ): void;
  identify(userId: string): void;
  reset(): void;
  pageview(path: string): void;
}

export interface AnalyticsServerAdapter {
  readonly id: AnalyticsProviderId;
  readonly capabilities: AnalyticsCapabilities;
  capture(
    event: ServerAnalyticsEvent,
    distinctId: string,
    clientIp: string | null,
    properties: ServerAnalyticsEventProperties | null,
  ): Promise<void>;
}

export const ANALYTICS_CAPTURE_TIMEOUT_MS = 2000;
