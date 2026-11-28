import type { IProject } from "@/db/schemas/types";
import { tabsStore } from "@/stores/tabs";
import { useSyncExternalStore } from "react";
import { useUser } from "./useUser";

export function useTabs() {
  const user = useUser();

  const tabs = useSyncExternalStore(
    tabsStore.subscribe,
    tabsStore.getSnapshot,
    tabsStore.getServerSnapshot,
  );

  const userId = user.data?.user?.userId ?? null;
  const userTabs = tabs.filter((tab) => tab.userId === userId);

  const addTab = (project: IProject) => tabsStore.add(project, userId ?? "");
  const removeTab = (projectId: string) => tabsStore.remove(projectId);

  return { tabs, userTabs, addTab, removeTab };
}
