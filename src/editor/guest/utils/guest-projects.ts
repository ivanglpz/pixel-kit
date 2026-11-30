import { isGuestImportId, normalizeImportName } from "@/domain/guest-import";
import type { SerializedProject } from "@/editor/core/serializer";
import { readGuestRecord, type GuestRecord } from "./guest-record";

export interface GuestProjectSummary {
  readonly id: string;
  readonly name: string;
  readonly updatedAt: number;
}

function toOpenableRecord(raw: unknown): GuestRecord | null {
  const read = readGuestRecord(raw);
  if (read === null || !isGuestImportId(read.record.importId)) return null;
  return read.record;
}

export function readGuestRecords(
  raws: readonly unknown[],
): readonly GuestRecord[] {
  return raws
    .flatMap((raw) => {
      const record = toOpenableRecord(raw);
      return record === null ? [] : [record];
    })
    .toSorted((left, right) => right.updatedAt - left.updatedAt);
}

export function toGuestProjectList(
  raws: readonly unknown[],
): readonly GuestProjectSummary[] {
  return readGuestRecords(raws).map((record) => ({
    id: record.importId,
    name: record.name,
    updatedAt: record.updatedAt,
  }));
}

export function renameGuestRecord(
  record: GuestRecord,
  name: string,
): GuestRecord {
  return { ...record, name: normalizeImportName(name) };
}

export function applyDocumentToRecord(
  record: GuestRecord,
  document: SerializedProject,
  now: number,
): GuestRecord {
  return { ...record, document, updatedAt: now };
}
