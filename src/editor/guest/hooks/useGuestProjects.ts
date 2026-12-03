import { useEffect, useEffectEvent, useState } from "react";
import {
  guestProjectsStore,
  type GuestStorageKind,
} from "@/editor/guest/stores/guest-projects";
import { guestTabsStore } from "@/editor/guest/stores/guest-tabs";
import { editorSessions } from "@/editor/bridge/registry";
import {
  toGuestProjectList,
  type GuestProjectSummary,
} from "@/editor/guest/utils/guest-projects";
import { guestSessionId } from "@/editor/guest/utils/guest-source";
import { closeGuestTab, pruneGuestTabs } from "@/editor/guest/utils/guest-tabs";

export type GuestProjectsState =
  | { readonly kind: "loading" }
  | {
      readonly kind: "ready";
      readonly projects: readonly GuestProjectSummary[];
      readonly storage: GuestStorageKind;
      readonly isFirstLoad: boolean;
    };

const LOADING: GuestProjectsState = { kind: "loading" };

function removeGuestProject(projectId: string) {
  guestTabsStore.write(
    closeGuestTab(guestTabsStore.getSnapshot(), projectId, null).tabs,
  );
  editorSessions.close(guestSessionId(projectId));
  return guestProjectsStore.remove(projectId);
}

export function useGuestProjects() {
  const [state, setState] = useState<GuestProjectsState>(LOADING);

  const rename = (projectId: string, name: string) =>
    guestProjectsStore.rename(projectId, name);

  const showList = useEffectEvent(
    (projects: readonly GuestProjectSummary[], storage: GuestStorageKind) => {
      guestTabsStore.write(
        pruneGuestTabs(
          guestTabsStore.getSnapshot(),
          projects.map((project) => project.id),
        ),
      );
      setState((current) => ({
        kind: "ready",
        projects,
        storage,
        isFirstLoad: current.kind === "loading",
      }));
    },
  );

  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      void guestProjectsStore.list().then((listed) => {
        if (controller.signal.aborted) return;
        showList(toGuestProjectList(listed.values), listed.kind);
      });
    };
    load();
    const unsubscribe = guestProjectsStore.subscribe(load);
    return () => {
      controller.abort();
      unsubscribe();
    };
  }, []);

  return { state, rename, remove: removeGuestProject };
}
