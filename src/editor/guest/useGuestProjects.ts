import { useEffect, useEffectEvent, useState } from "react";
import {
  guestProjectsStore,
  type GuestStorageKind,
} from "@/stores/guestProjects";
import { guestTabsStore } from "@/stores/guestTabs";
import { editorSessions } from "../bridge/registry";
import {
  toGuestProjectList,
  type GuestProjectSummary,
} from "../utils/guestProjects";
import { guestSessionId } from "../utils/guestSource";
import { closeGuestTab, pruneGuestTabs } from "../utils/guestTabs";

export type GuestProjectsState =
  | { readonly kind: "loading" }
  | {
      readonly kind: "ready";
      readonly projects: readonly GuestProjectSummary[];
      readonly storage: GuestStorageKind;
      readonly isFirstLoad: boolean;
    };

const LOADING: GuestProjectsState = { kind: "loading" };

export function useGuestProjects() {
  const [state, setState] = useState<GuestProjectsState>(LOADING);

  const rename = (projectId: string, name: string) =>
    guestProjectsStore.rename(projectId, name);

  const remove = (projectId: string) => {
    guestTabsStore.write(
      closeGuestTab(guestTabsStore.getSnapshot(), projectId, null).tabs,
    );
    editorSessions.close(guestSessionId(projectId));
    return guestProjectsStore.remove(projectId);
  };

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

  return { state, rename, remove };
}
