import { TooltipProvider } from "@/components/ui/tooltip";
import { useIdentifyAnalyticsUser } from "@/features/account";
import { useLastOrganization } from "@/features/organizations";
import { useTabs } from "./useTabs";
import { resetUser } from "@/analytics/client";
import {
  buildHomeHref,
  buildNewProjectHref,
  buildProjectHref,
  buildProjectsHref,
} from "@/config/routes";
import { useQueryClient } from "@tanstack/react-query";
import Cookies from "js-cookie";
import { Home, Plus } from "lucide-react";
import { useRouter } from "next/router";
import { useState } from "react";
import { editorSessions } from "../bridge/registry";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { useUnsavedGuard } from "@/editor/hooks/project/useUnsavedGuard";
import { AppBarLink } from "./AppBarLink";
import { ProfileMenu } from "./ProfileMenu";
import { ProjectTabs } from "./ProjectTabs";
import { UnsavedChangesDialog } from "./UnsavedChangesDialog";
import { useTranslations } from "next-intl";

export function AppBar() {
  const t = useTranslations("editor.appBar");
  const router = useRouter();
  const queryClient = useQueryClient();
  const selectedId = useRouteProjectId();
  const lastOrganizationId = useLastOrganization();

  const [closingTabId, setClosingTabId] = useState<string | null>(null);

  const { userTabs, removeTab } = useTabs();
  const unsavedGuard = useUnsavedGuard();

  const savingTabId = unsavedGuard.isSaving ? closingTabId : null;
  const newProjectHref =
    lastOrganizationId === null
      ? buildHomeHref()
      : buildNewProjectHref(lastOrganizationId);

  const closeTab = (projectId: string) => {
    const remainingTabs = userTabs.filter((tab) => tab._id !== projectId);
    removeTab(projectId);
    editorSessions.close(projectId);
    if (selectedId !== projectId) return;
    void router.push(
      remainingTabs.length > 0
        ? buildProjectHref(remainingTabs[0]._id)
        : buildHomeHref(),
    );
  };

  const closeOtherTabs = (keepId: string) => {
    userTabs
      .filter((tab) => tab._id !== keepId)
      .forEach((tab) => {
        removeTab(tab._id);
        editorSessions.close(tab._id);
      });
    if (selectedId !== keepId) void router.push(buildProjectHref(keepId));
  };

  const logout = () => {
    editorSessions.clear();
    queryClient.clear();
    Cookies.remove("accessToken");
    resetUser();
    void router.replace("/");
  };

  const handleCloseTab = async (projectId: string) => {
    setClosingTabId(projectId);
    await unsavedGuard.guard([projectId], () => closeTab(projectId));
    setClosingTabId(null);
  };

  const handleCloseOtherTabs = (keepId: string) =>
    unsavedGuard.guard(
      userTabs.map((tab) => tab._id).filter((id) => id !== keepId),
      () => closeOtherTabs(keepId),
    );

  const handleLogout = () =>
    unsavedGuard.guard(editorSessions.getSnapshot().liveIds, logout);

  useIdentifyAnalyticsUser();

  return (
    <TooltipProvider>
      <header className="flex h-10 shrink-0 items-center gap-2 border-b border-edge bg-panel px-2">
        <AppBarLink
          href={buildProjectsHref(lastOrganizationId)}
          label={t("projects")}
        >
          <Home />
        </AppBarLink>
        <ProjectTabs
          savingTabId={savingTabId}
          onCloseTab={handleCloseTab}
          onCloseOtherTabs={handleCloseOtherTabs}
        />
        <AppBarLink href={newProjectHref} label={t("newProject")}>
          <Plus />
        </AppBarLink>
        <div className="ml-auto flex items-center">
          <ProfileMenu onLogout={handleLogout} />
        </div>
        <UnsavedChangesDialog
          open={unsavedGuard.isBlocked}
          onCancel={unsavedGuard.cancel}
          onDiscard={unsavedGuard.discard}
        />
      </header>
    </TooltipProvider>
  );
}
