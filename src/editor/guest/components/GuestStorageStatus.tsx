import { AlertTriangle, HardDrive, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { GuestStorageStatus as StorageStatus } from "@/editor/guest/hooks/useGuestProject";

interface GuestStorageStatusProps {
  readonly status: StorageStatus;
}

const STATUS_ICONS = {
  saved: HardDrive,
  saving: Loader2,
  unavailable: AlertTriangle,
} as const;

export function GuestStorageStatus({ status }: GuestStorageStatusProps) {
  const t = useTranslations("editor.guest.storage");

  const Icon = STATUS_ICONS[status];

  return (
    <div
      role="status"
      className={cn(
        "flex shrink-0 items-center gap-1.5 text-2xs",
        status === "unavailable" ? "text-destructive" : "text-subtle",
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "size-3.5",
          status === "saving" && "animate-spin motion-reduce:animate-none",
        )}
      />
      <span className="sr-only sm:not-sr-only">{t(status)}</span>
    </div>
  );
}
