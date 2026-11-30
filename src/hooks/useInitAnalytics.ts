import { initAnalytics, trackPendingAuthEvent } from "@/services/analytics";
import { useEffect } from "react";

export function useInitAnalytics() {
  useEffect(() => {
    initAnalytics();
    trackPendingAuthEvent();
  }, []);
}
