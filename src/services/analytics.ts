import {
  ANALYTICS_NO_CAPTURE_CLASS,
  ANALYTICS_PROXY_PATH,
  posthogHosts,
  readAnalyticsConfig,
} from "@/utils/analytics";
import posthog from "posthog-js";

export interface AnalyticsEvents {
  readonly signed_up: Record<string, never>;
  readonly logged_in: Record<string, never>;
  readonly project_created: Record<string, never>;
  readonly project_duplicated: Record<string, never>;
  readonly selection_exported: {
    readonly format: string;
    readonly count: number;
  };
}

export type AnalyticsEvent = keyof AnalyticsEvents;

type EventArgs<E extends AnalyticsEvent> =
  AnalyticsEvents[E] extends Record<string, never>
    ? []
    : [properties: AnalyticsEvents[E]];

const CONFIG = readAnalyticsConfig({
  key: process.env.NEXT_PUBLIC_POSTHOG_KEY,
  region: process.env.NEXT_PUBLIC_POSTHOG_REGION,
});

function isActive(): boolean {
  return CONFIG !== null && typeof window !== "undefined" && posthog.__loaded;
}

export function initAnalytics(): void {
  if (CONFIG === null || typeof window === "undefined" || posthog.__loaded) {
    return;
  }
  posthog.init(CONFIG.key, {
    api_host: ANALYTICS_PROXY_PATH,
    ui_host: posthogHosts(CONFIG.region).ui,
    capture_pageview: "history_change",
    capture_pageleave: true,
    person_profiles: "identified_only",
    session_recording: {
      maskAllInputs: true,
      blockClass: ANALYTICS_NO_CAPTURE_CLASS,
    },
  });
}

export function track<E extends AnalyticsEvent>(
  event: E,
  ...args: EventArgs<E>
): void {
  if (!isActive()) return;
  posthog.capture(event, args[0]);
}

export function identifyUser(userId: string): void {
  if (!isActive() || posthog.get_distinct_id() === userId) return;
  posthog.identify(userId);
}

export function resetUser(): void {
  if (!isActive()) return;
  posthog.reset();
}
