import type { AnalyticsClientAdapter } from "../types";
import { POSTHOG_CAPABILITIES } from "./posthogCapabilities";
import {
  ANALYTICS_APP_NAME,
  ANALYTICS_NO_CAPTURE_CLASS,
  ANALYTICS_NO_RAGECLICK_CLASS,
  ANALYTICS_PROXY_PATH,
  ANALYTICS_TEXT_ENTRY_SELECTORS,
  posthogHosts,
  type AnalyticsConfig,
} from "@/utils/analytics";
import posthog from "posthog-js";

export function createPosthogAdapter(
  config: AnalyticsConfig,
): AnalyticsClientAdapter {
  return {
    id: "posthog",
    capabilities: POSTHOG_CAPABILITIES,
    init() {
      if (posthog.__loaded) return;
      posthog.init(config.token, {
        api_host: ANALYTICS_PROXY_PATH,
        ui_host: posthogHosts(config.region).ui,
        capture_pageview: "history_change",
        capture_pageleave: true,
        person_profiles: "identified_only",
        capture_exceptions: true,
        rageclick: {
          css_selector_ignorelist: [
            `.${ANALYTICS_NO_RAGECLICK_CLASS}`,
            `.${ANALYTICS_NO_CAPTURE_CLASS}`,
            ...ANALYTICS_TEXT_ENTRY_SELECTORS,
          ],
        },
        session_recording: {
          maskAllInputs: true,
          blockClass: ANALYTICS_NO_CAPTURE_CLASS,
        },
      });
      posthog.register({ app: ANALYTICS_APP_NAME });
    },
    track(event, properties) {
      if (!posthog.__loaded) return;
      if (properties === null) posthog.capture(event);
      else posthog.capture(event, properties);
    },
    identify(userId) {
      if (!posthog.__loaded || posthog.get_distinct_id() === userId) return;
      posthog.identify(userId);
    },
    reset() {
      if (!posthog.__loaded) return;
      posthog.reset();
    },
    pageview(path) {
      if (!posthog.__loaded) return;
      posthog.capture("$pageview", { $pathname: path });
    },
  };
}
