import { dashboardPrefsStore } from "@/stores/dashboardPrefs";
import { useSyncExternalStore } from "react";

export function useDashboardPrefs() {
  const prefs = useSyncExternalStore(
    dashboardPrefsStore.subscribe,
    dashboardPrefsStore.getSnapshot,
    dashboardPrefsStore.getServerSnapshot,
  );

  return {
    sort: prefs.sort,
    view: prefs.view,
    setSort: dashboardPrefsStore.setSort,
    setView: dashboardPrefsStore.setView,
  };
}
