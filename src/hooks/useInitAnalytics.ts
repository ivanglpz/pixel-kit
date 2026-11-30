import { initAnalytics, trackPendingAuthEvent } from "@/analytics/client";
import { useEffect } from "react";

export function useInitAnalytics() {
  useEffect(() => {
    initAnalytics();
    trackPendingAuthEvent();
  }, []);
}
