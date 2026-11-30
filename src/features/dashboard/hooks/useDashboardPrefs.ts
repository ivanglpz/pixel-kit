import { useStore } from "@/hooks/useStore";
import { dashboardPrefsStore } from "@/features/dashboard/stores/dashboard-prefs";
import type {
  ProjectSort,
  ProjectsViewMode,
} from "@/features/dashboard/utils/project-list";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

export function useDashboardPrefs() {
  const t = useTranslations("toasts");
  const prefs = useStore(dashboardPrefsStore);

  const setSort = (sort: ProjectSort) => {
    if (!dashboardPrefsStore.setSort(sort)) toast.error(t("prefsSaveFailed"));
  };

  const setView = (view: ProjectsViewMode) => {
    if (!dashboardPrefsStore.setView(view)) toast.error(t("prefsSaveFailed"));
  };

  return { sort: prefs.sort, view: prefs.view, setSort, setView };
}
