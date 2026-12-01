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
import type { GuestStorageStatus } from "./useGuestProject";

interface LocalSaveState {
  readonly status: GuestStorageStatus;
  readonly warned: boolean;
}

export function useGuestLocalSave(
  projectId: string,
  initialStatus: GuestStorageStatus,
): GuestStorageStatus {
  const core = useCore();
  const t = useTranslations("editor.guest.toasts");
  const [storage, setStorage] = useState<LocalSaveState>({
    status: initialStatus,
    warned: initialStatus === "unavailable",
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

  useEffect(() => {
    const save = () => {
      if (!core.hasUnsavedChanges()) return;
      const version = core.getSnapshot().doc.version;
      reportStatus("saving");
      void guestProjectsStore
        .saveDocument(projectId, core.serialize(), Date.now())
        .then((written) => {
          if (written.kind !== "ok") {
            reportStatus("unavailable");
            return;
          }
          if (core.getSnapshot().doc.version === version) core.markSaved();
          reportStatus("saved");
        });
    };
    const debounce = createIdleDebounce(save, GUEST_LOCAL_SAVE_DELAY_MS);
    const editTracking = { isTracked: false };
    const handleDocChange = () => {
      if (!editTracking.isTracked && core.hasUnsavedChanges()) {
        editTracking.isTracked = true;
        track("guest_edited");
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
  }, [core, projectId]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (core.hasUnsavedChanges()) event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [core]);

  return storage.status;
}
