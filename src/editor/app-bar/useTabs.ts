import type { IProject } from "@/domain/types";
import { useStore } from "@/hooks/useStore";
import { tabsStore } from "./tabs";
import { useUser } from "@/features/account";

export function useTabs() {
  const user = useUser();

  const tabs = useStore(tabsStore);

  const userId = user.data?.userId ?? null;
  const userTabs = tabs.filter((tab) => tab.userId === userId);

  const addTab = (project: IProject) => {
    if (userId !== null) tabsStore.add(project, userId);
  };
  const removeTab = (projectId: string) => tabsStore.remove(projectId);

  return { tabs, userTabs, addTab, removeTab };
}
