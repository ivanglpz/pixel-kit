import { dashboardPrefsStore } from "@/stores/dashboardPrefs";
import type { ProjectSort, ProjectsViewMode } from "@/utils/projectList";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";

export function useDashboardPrefs() {
  const t = useTranslations("toasts");
  const prefs = useSyncExternalStore(
    dashboardPrefsStore.subscribe,
    dashboardPrefsStore.getSnapshot,
    dashboardPrefsStore.getServerSnapshot,
  );

  const setSort = (sort: ProjectSort) => {
    if (!dashboardPrefsStore.setSort(sort)) toast.error(t("prefsSaveFailed"));
  };

  const setView = (view: ProjectsViewMode) => {
    if (!dashboardPrefsStore.setView(view)) toast.error(t("prefsSaveFailed"));
  };

  return { sort: prefs.sort, view: prefs.view, setSort, setView };
}
