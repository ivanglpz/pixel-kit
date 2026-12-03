import { resetUser } from "@/analytics/client";
import { buildHomeHref, buildProjectHref } from "@/config/routes";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { useUnsavedGuard } from "@/editor/hooks/project/useUnsavedGuard";
import { useQueryClient } from "@tanstack/react-query";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import { useState } from "react";
import { editorSessions } from "../bridge/registry";
import { useTabs } from "./useTabs";

function useTabClosers() {
  const router = useRouter();
  const selectedId = useRouteProjectId();
  const { userTabs, removeTab } = useTabs();

  const closeTab = (projectId: string) => {
    const remainingTabs = userTabs.filter((tab) => tab._id !== projectId);
    removeTab(projectId);
    editorSessions.close(projectId);
    if (selectedId !== projectId) return;
    const [nextTab] = remainingTabs;
    void router.push(
      nextTab !== undefined ? buildProjectHref(nextTab._id) : buildHomeHref(),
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

  return { userTabs, closeTab, closeOtherTabs };
}

function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return () => {
    editorSessions.clear();
    queryClient.clear();
    Cookies.remove("accessToken");
    resetUser();
    void router.replace("/");
  };
}

export function useAppBarActions() {
  const [closingTabId, setClosingTabId] = useState<string | null>(null);

  const { userTabs, closeTab, closeOtherTabs } = useTabClosers();
  const logout = useLogout();
  const unsavedGuard = useUnsavedGuard();

  const savingTabId = unsavedGuard.isSaving ? closingTabId : null;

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

  return {
    savingTabId,
    unsavedGuard,
    handleCloseTab,
    handleCloseOtherTabs,
    handleLogout,
  };
}
