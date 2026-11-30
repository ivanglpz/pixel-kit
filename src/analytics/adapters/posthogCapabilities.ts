import type { AnalyticsCapabilities } from "../types";

export const POSTHOG_CAPABILITIES: AnalyticsCapabilities = {
  track: true,
  identify: true,
  reset: true,
  pageview: true,
  sessionRecording: true,
  serverCapture: true,
};
