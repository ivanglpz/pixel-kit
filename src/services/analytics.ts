import {
  ANALYTICS_APP_NAME,
  ANALYTICS_NO_CAPTURE_CLASS,
  ANALYTICS_NO_RAGECLICK_CLASS,
  ANALYTICS_PROXY_PATH,
  posthogHosts,
  readAnalyticsConfig,
} from "@/utils/analytics";
import {
  AUTH_EVENT_COOKIE,
  parseAuthEvent,
  type AuthMethod,
} from "@/utils/oauth";
import Cookies from "js-cookie";
import type { GateReason } from "@/editor/projects";
import posthog from "posthog-js";

export interface AnalyticsEvents {
  readonly signed_up: { readonly method: AuthMethod };
  readonly logged_in: { readonly method: AuthMethod };
  readonly project_created: Record<string, never>;
  readonly project_duplicated: Record<string, never>;
  readonly remix_clicked: {
    readonly source: "public_view" | "showcase";
    readonly signed_in: boolean;
  };
  readonly project_remixed: Record<string, never>;
  readonly selection_exported: {
    readonly format: string;
    readonly count: number;
  };
  readonly organization_created: Record<string, never>;
  readonly member_invited: { readonly role: string };
  readonly invitation_accepted: Record<string, never>;
  readonly asset_uploaded: Record<string, never>;
  readonly access_token_created: Record<string, never>;
  readonly access_token_revoked: Record<string, never>;
  readonly guest_started: { readonly source: "template" | "remix" };
  readonly guest_gate_shown: { readonly reason: GateReason };
  readonly guest_imported: { readonly droppedCount: number };
}

export type AnalyticsEvent = keyof AnalyticsEvents;

type EventArgs<E extends AnalyticsEvent> =
  AnalyticsEvents[E] extends Record<string, never>
    ? []
    : [properties: AnalyticsEvents[E]];

const CONFIG = readAnalyticsConfig({
  token: process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
  host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  nodeEnv: process.env.NODE_ENV,
});

function isActive(): boolean {
  return CONFIG !== null && typeof window !== "undefined" && posthog.__loaded;
}

export function initAnalytics(): void {
  if (CONFIG === null || typeof window === "undefined" || posthog.__loaded) {
    return;
  }
  posthog.init(CONFIG.token, {
    api_host: ANALYTICS_PROXY_PATH,
    ui_host: posthogHosts(CONFIG.region).ui,
    capture_pageview: "history_change",
    capture_pageleave: true,
    person_profiles: "identified_only",
    rageclick: {
      css_selector_ignorelist: [
        `.${ANALYTICS_NO_RAGECLICK_CLASS}`,
        `.${ANALYTICS_NO_CAPTURE_CLASS}`,
      ],
    },
    session_recording: {
      maskAllInputs: true,
      blockClass: ANALYTICS_NO_CAPTURE_CLASS,
    },
  });
  posthog.register({ app: ANALYTICS_APP_NAME });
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

export function trackPendingAuthEvent(): void {
  const pending = parseAuthEvent(Cookies.get(AUTH_EVENT_COOKIE));
  if (pending === null) return;
  Cookies.remove(AUTH_EVENT_COOKIE);
  track(pending.event, { method: pending.method });
}
