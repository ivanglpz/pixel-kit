import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { guestProjectStorage } from "@/stores/guestProject";
import { useCore } from "../bridge/CoreContext";
import {
  GUEST_LOCAL_SAVE_DELAY_MS,
  GUEST_STORAGE_TOAST_ID,
} from "../constants/guest";
import { createIdleDebounce } from "../hooks/idle-debounce";
import { updateGuestRecord, type GuestRecord } from "../utils/guestRecord";
import type { GuestStorageStatus } from "./useGuestProject";

interface LocalSaveState {
  readonly status: GuestStorageStatus;
  readonly warned: boolean;
}

export function useGuestLocalSave(
  record: GuestRecord,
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

  const saveNow = useEffectEvent(() => {
    if (!core.hasUnsavedChanges()) return;
    const doc = core.getSnapshot().doc;
    void guestProjectStorage
      .save(updateGuestRecord(record, doc, Date.now()))
      .then((written) => {
        if (written.kind !== "ok") {
          reportStatus("unavailable");
          return;
        }
        if (core.getSnapshot().doc.version === doc.version) core.markSaved();
        reportStatus("saved");
      });
  });

  useEffect(() => {
    const debounce = createIdleDebounce(saveNow, GUEST_LOCAL_SAVE_DELAY_MS);
    const unsubscribe = core.subscribe("doc", debounce.schedule);
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "hidden") return;
      debounce.cancel();
      saveNow();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      unsubscribe();
      debounce.cancel();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      saveNow();
    };
  }, [core]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (core.hasUnsavedChanges()) event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [core]);

  return storage.status;
}
