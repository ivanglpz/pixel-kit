import { initAnalytics, trackPendingAuthEvent } from "@/analytics/client";
import { isEmbedPath } from "@/config/routes";
import { useEffect } from "react";

export function startAnalyticsOutsideEmbed(
  pathname: string,
  start: () => void,
): void {
  if (!isEmbedPath(pathname)) start();
}

function startAnalytics() {
  initAnalytics();
  trackPendingAuthEvent();
}

export function useInitAnalytics() {
  useEffect(() => {
    startAnalyticsOutsideEmbed(window.location.pathname, startAnalytics);
  }, []);
}
