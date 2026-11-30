import { useStore } from "@/hooks/useStore";
import type { IProject } from "@/db/schemas/types";
import { tabsStore } from "@/stores/tabs";
import { useUser } from "./useUser";

export function useTabs() {
  const user = useUser();

  const tabs = useStore(tabsStore);

  const userId = user.data?.userId ?? null;
  const userTabs = tabs.filter((tab) => tab.userId === userId);

  // eslint-disable-next-line no-restricted-syntax -- tabs are keyed by user and the store needs a string; before the profile loads they are saved under ""
  const addTab = (project: IProject) => tabsStore.add(project, userId ?? "");
  const removeTab = (projectId: string) => tabsStore.remove(projectId);

  return { tabs, userTabs, addTab, removeTab };
}
