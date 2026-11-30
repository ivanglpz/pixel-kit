import { useStore } from "@/hooks/useStore";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { guestTabsStore } from "@/editor/guest/stores/guest-tabs";
import {
  buildGuestHref,
  buildGuestProjectHref,
} from "@/utils/organizationRoutes";
import { editorSessions } from "@/editor/bridge/registry";
import type { GuestProjectSummary } from "@/editor/guest/utils/guest-projects";
import { guestSessionId } from "@/editor/guest/utils/guest-source";
import {
  closeGuestTab,
  openGuestTab,
  pruneGuestTabs,
} from "@/editor/guest/utils/guest-tabs";

export function useGuestTabs(
  activeId: string,
  projects: readonly GuestProjectSummary[] | null,
) {
  const router = useRouter();
  const storedTabs = useStore(guestTabsStore);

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
