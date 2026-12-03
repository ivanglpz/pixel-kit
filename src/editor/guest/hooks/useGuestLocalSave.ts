import { track } from "@/analytics/client";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { guestProjectsStore } from "@/editor/guest/stores/guest-projects";
import { useCore } from "@/editor/bridge/CoreContext";
import {
  GUEST_LOCAL_SAVE_DELAY_MS,
  GUEST_STORAGE_TOAST_ID,
} from "@/editor/constants/guest";
import { createIdleDebounce } from "@/editor/hooks/project/idle-debounce";
import type { EditorCore } from "@/editor/core/session";
import type { GuestEntry } from "@/domain/guest-entry";
import type { GuestStorageStatus } from "./useGuestProject";

interface LocalSaveState {
  readonly status: GuestStorageStatus;
  readonly warned: boolean;
}

interface GuestLocalSave {
  readonly status: GuestStorageStatus;
  readonly hasEdited: boolean;
}

function createSave(
  core: EditorCore,
  projectId: string,
  onStatus: (status: GuestStorageStatus) => void,
) {
  return () => {
    if (!core.hasUnsavedChanges()) return;
    const version = core.getSnapshot().doc.version;
    onStatus("saving");
    void guestProjectsStore
      .saveDocument(projectId, core.serialize(), Date.now())
      .then((written) => {
        if (written.kind !== "ok") {
          onStatus("unavailable");
          return;
        }
        if (core.getSnapshot().doc.version === version) core.markSaved();
        onStatus("saved");
      });
  };
}

function subscribeLocalSave(
  core: EditorCore,
  projectId: string,
  onStatus: (status: GuestStorageStatus) => void,
  onFirstEdit: () => void,
) {
  const save = createSave(core, projectId, onStatus);
  const debounce = createIdleDebounce(save, GUEST_LOCAL_SAVE_DELAY_MS);
  const editTracking = { current: false };
  const handleDocChange = () => {
    if (!editTracking.current && core.hasUnsavedChanges()) {
      editTracking.current = true;
      onFirstEdit();
    }
    debounce.schedule();
  };
  const unsubscribe = core.subscribe("doc", handleDocChange);
  const handleVisibilityChange = () => {
    if (document.visibilityState !== "hidden") return;
    debounce.cancel();
    save();
  };
  document.addEventListener("visibilitychange", handleVisibilityChange);
  return () => {
    unsubscribe();
    debounce.cancel();
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    save();
  };
}

function useBeforeUnloadGuard(core: EditorCore) {
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (core.hasUnsavedChanges()) event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [core]);
}

export function useGuestLocalSave(
  projectId: string,
  initialStatus: GuestStorageStatus,
  entry: GuestEntry,
): GuestLocalSave {
  const core = useCore();
  const t = useTranslations("editor.guest.toasts");
  const [storage, setStorage] = useState<LocalSaveState>({
    status: initialStatus,
    warned: initialStatus === "unavailable",
  });
  const [hasEdited, setHasEdited] = useState(false);
  const reportFirstEdit = useEffectEvent(() => {
    track("guest_edited", { source: entry });
    setHasEdited(true);
  });

  const reportStatus = useEffectEvent((next: GuestStorageStatus) => {
    const shouldWarn = next === "unavailable" && !storage.warned;
    setStorage((current) => ({
      status: next,
      warned: current.warned || next === "unavailable",
    }));
    if (shouldWarn) {
      toast.error(t("storageUnavailable"), { id: GUEST_STORAGE_TOAST_ID });
    }
  });

  useBeforeUnloadGuard(core);

  useEffect(
    () =>
      subscribeLocalSave(
        core,
        projectId,
        (status) => reportStatus(status),
        () => reportFirstEdit(),
      ),
    [core, projectId],
  );

  return { status: storage.status, hasEdited };
}
