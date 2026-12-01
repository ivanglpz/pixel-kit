import type { SessionState } from "@/domain/auth-next";
import type { DeviceType } from "@/utils/device-type";

interface GalleryOpenInput {
  readonly deviceType: DeviceType;
  readonly session: SessionState;
  readonly isPlainClick: boolean;
}

export function opensEditableCopy({
  deviceType,
  session,
  isPlainClick,
}: GalleryOpenInput): boolean {
  return deviceType === "desktop" && session !== "signed-in" && isPlainClick;
}

interface ClickModifiers {
  readonly button: number;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}

export function isPlainClick(event: ClickModifiers): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
