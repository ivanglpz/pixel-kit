import { AlertTriangle, HardDrive } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { GuestStorageStatus as StorageStatus } from "./useGuestProject";

interface GuestStorageStatusProps {
  readonly status: StorageStatus;
}

export function GuestStorageStatus({ status }: GuestStorageStatusProps) {
  const t = useTranslations("editor.guest.storage");

  const isSaved = status === "saved";

  return (
    <div
      role="status"
      className={cn(
        "flex shrink-0 items-center gap-1.5 text-2xs",
        isSaved ? "text-subtle" : "text-destructive",
      )}
    >
      {isSaved ? (
        <HardDrive aria-hidden className="size-3.5" />
      ) : (
        <AlertTriangle aria-hidden className="size-3.5" />
      )}
      <span className="sr-only sm:not-sr-only">
        {isSaved ? t("saved") : t("unavailable")}
      </span>
    </div>
  );
}
