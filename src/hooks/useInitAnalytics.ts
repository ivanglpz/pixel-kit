import { initAnalytics } from "@/services/analytics";
import { useEffect } from "react";

export function useInitAnalytics() {
  useEffect(() => {
    initAnalytics();
  }, []);
}
