export type GuestEntry = "gallery" | "direct";

export const GUEST_ENTRY_PARAM = "from";

const GALLERY_ENTRY: GuestEntry = "gallery";

export function readGuestEntry(value: unknown): GuestEntry {
  return value === GALLERY_ENTRY ? GALLERY_ENTRY : "direct";
}

export function guestEntryParam(entry: GuestEntry): string | null {
  return entry === GALLERY_ENTRY ? GALLERY_ENTRY : null;
}
