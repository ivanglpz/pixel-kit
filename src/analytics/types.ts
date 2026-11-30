import type {
  AnalyticsEvent,
  AnalyticsEventProperties,
  ServerAnalyticsEvent,
} from "./events";

export type AnalyticsProviderId =
  | "posthog"
  | "plausible"
  | "umami"
  | "ga4"
  | "vercel";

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
  capture(event: ServerAnalyticsEvent, distinctId: string): Promise<void>;
}

export const ANALYTICS_CAPTURE_TIMEOUT_MS = 2000;
