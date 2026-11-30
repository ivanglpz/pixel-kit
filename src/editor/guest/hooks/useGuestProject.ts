import { useTranslations } from "next-intl";
import { useRouter } from "next/router";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { guestProjectsStore } from "@/editor/guest/stores/guest-projects";
import { buildGuestHref } from "@/utils/organizationRoutes";
import { editorSessions } from "@/editor/bridge/registry";
import { GUEST_STORAGE_TOAST_ID } from "@/editor/constants/guest";
import type { DocumentState } from "@/editor/core/document";
import { detachVariableBindings } from "@/editor/core/variables/detach";
import { readGuestRecord } from "@/editor/guest/utils/guest-record";
import { guestSessionId } from "@/editor/guest/utils/guest-source";

export type GuestStorageStatus = "saved" | "saving" | "unavailable";

export type GuestProjectState =
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly storage: GuestStorageStatus }
  | { readonly kind: "error" };

interface GuestProjectCell {
  readonly projectId: string;
  readonly state: GuestProjectState;
}

const LOADING: GuestProjectState = { kind: "loading" };

function openGuestSession(projectId: string, doc: DocumentState) {
  const sessionId = guestSessionId(projectId);
  const opened = editorSessions.open(sessionId, doc);
  if (opened.kind !== "restore-failed") return;
  editorSessions.close(sessionId);
  const reopened = editorSessions.open(sessionId, doc);
  if (reopened.kind === "restore-failed") {
    throw new Error("The guest session couldn't be opened");
  }
}

export function useGuestProject(projectId: string) {
  const router = useRouter();
  const t = useTranslations("editor.guest");
  const [cell, setCell] = useState<GuestProjectCell>({
    projectId,
    state: LOADING,
  });
  const [attempt, setAttempt] = useState(0);

  const state = cell.projectId === projectId ? cell.state : LOADING;

  const retry = () => {
    setCell({ projectId, state: LOADING });
    setAttempt((current) => current + 1);
  };

  const showProject = useEffectEvent(
    (openedId: string, storage: GuestStorageStatus) => {
      if (storage === "unavailable") {
        toast.error(t("toasts.storageUnavailable"), {
          id: GUEST_STORAGE_TOAST_ID,
        });
      }
      setCell({ projectId: openedId, state: { kind: "ready", storage } });
    },
  );

  const leaveMissing = useEffectEvent(() => {
    void router.replace(buildGuestHref(), undefined, { shallow: true });
  });

  const failProject = useEffectEvent((failedId: string) =>
    setCell({ projectId: failedId, state: { kind: "error" } }),
  );

  useEffect(() => {
    const controller = new AbortController();
    guestProjectsStore
      .get(projectId)
      .then((stored) => {
        if (controller.signal.aborted) return;
        const read = readGuestRecord(stored.value);
        if (read === null) {
          leaveMissing();
          return;
        }
        openGuestSession(projectId, detachVariableBindings(read.doc));
        showProject(projectId, stored.kind === "ok" ? "saved" : "unavailable");
      })
      .catch(() => {
        if (!controller.signal.aborted) failProject(projectId);
      });
    return () => controller.abort();
  }, [projectId, attempt]);

  return { state, retry };
}
