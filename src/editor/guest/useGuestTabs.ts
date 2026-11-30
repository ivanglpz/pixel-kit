import { useRouter } from "next/router";
import { useEffect, useSyncExternalStore } from "react";
import { guestTabsStore } from "@/stores/guestTabs";
import {
  buildGuestHref,
  buildGuestProjectHref,
} from "@/utils/organizationRoutes";
import { editorSessions } from "../bridge/registry";
import type { GuestProjectSummary } from "../utils/guestProjects";
import { guestSessionId } from "../utils/guestSource";
import {
  closeGuestTab,
  openGuestTab,
  pruneGuestTabs,
} from "../utils/guestTabs";

export function useGuestTabs(
  activeId: string,
  projects: readonly GuestProjectSummary[] | null,
) {
  const router = useRouter();
  const storedTabs = useSyncExternalStore(
    guestTabsStore.subscribe,
    guestTabsStore.getSnapshot,
    guestTabsStore.getServerSnapshot,
  );

  const knownIds =
    projects === null ? null : projects.map((project) => project.id);
  const tabIds =
    knownIds === null ? storedTabs : pruneGuestTabs(storedTabs, knownIds);
  const tabs = tabIds.flatMap((id) => {
    const project = projects?.find((candidate) => candidate.id === id) ?? null;
    return project === null ? [] : [project];
  });

  const closeTab = (projectId: string) => {
    const closed = closeGuestTab(tabIds, projectId, activeId);
    guestTabsStore.write(closed.tabs);
    if (projectId === activeId) {
      const href =
        closed.activeId === null
          ? buildGuestHref()
          : buildGuestProjectHref(closed.activeId);
      void router.replace(href, undefined, { shallow: true });
    }
    editorSessions.close(guestSessionId(projectId));
  };

  useEffect(() => {
    guestTabsStore.write(openGuestTab(guestTabsStore.getSnapshot(), activeId));
  }, [activeId]);

  return { tabs, closeTab };
}
