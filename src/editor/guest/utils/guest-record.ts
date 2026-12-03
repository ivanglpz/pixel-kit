import { v4 as createId } from "uuid";
import {
  createDocumentState,
  type DocumentState,
} from "@/editor/core/document";
import { DEFAULT_PAGE_COLOR } from "@/editor/core/factory";
import { BASE_SCHEMA_VERSION } from "@/editor/core/migrations";
import { isRecord } from "@/editor/core/schema";
import {
  loadProject,
  serializeProject,
  type SerializedProject,
} from "@/editor/core/serializer";
import { isGuestSource, type GuestSource } from "./guest-source";

export const GUEST_RECORD_VERSION = 1;

export const GUEST_FALLBACK_PAGE_NAME = "Page 1";

export interface GuestRecord {
  readonly recordVersion: typeof GUEST_RECORD_VERSION;
  readonly importId: string;
  readonly name: string;
  readonly source: GuestSource;
  readonly document: SerializedProject;
  readonly updatedAt: number;
}

export interface GuestRecordRead {
  readonly record: GuestRecord;
  readonly doc: DocumentState;
}

export interface GuestRecordInput {
  readonly name: string;
  readonly source: GuestSource;
  readonly doc: DocumentState;
  readonly now: number;
}

export function createGuestRecord(input: GuestRecordInput): GuestRecord {
  return {
    recordVersion: GUEST_RECORD_VERSION,
    importId: createId(),
    name: input.name,
    source: input.source,
    document: serializeProject(input.doc),
    updatedAt: input.now,
  };
}

export function isGuestRecordEnvelope(raw: unknown): raw is GuestRecord {
  return (
    isRecord(raw) &&
    raw.recordVersion === GUEST_RECORD_VERSION &&
    typeof raw.importId === "string" &&
    typeof raw.name === "string" &&
    typeof raw.updatedAt === "number" &&
    isGuestSource(raw.source) &&
    isRecord(raw.document)
  );
}

function isUsableDocument(doc: DocumentState): boolean {
  return (
    doc.pages.length > 0 && doc.pages.every((page) => page.status === "loaded")
  );
}

export function readGuestRecord(raw: unknown): GuestRecordRead | null {
  if (
    !isRecord(raw) ||
    raw.recordVersion !== GUEST_RECORD_VERSION ||
    typeof raw.importId !== "string" ||
    typeof raw.name !== "string" ||
    typeof raw.updatedAt !== "number" ||
    !isGuestSource(raw.source)
  ) {
    return null;
  }
  const loaded = loadProject(raw.document);
  if (loaded.kind === "invalid" || !isUsableDocument(loaded.doc)) return null;
  const doc = loaded.doc;
  return {
    doc,
    record: {
      recordVersion: GUEST_RECORD_VERSION,
      importId: raw.importId,
      name: raw.name,
      source: raw.source,
      document: serializeProject(doc),
      updatedAt: raw.updatedAt,
    },
  };
}

export function createEmptyGuestDocument(pageId: string): DocumentState {
  return createDocumentState({
    schemaVersion: BASE_SCHEMA_VERSION,
    currentPageId: pageId,
    pages: [
      {
        id: pageId,
        name: GUEST_FALLBACK_PAGE_NAME,
        color: DEFAULT_PAGE_COLOR,
        isVisible: true,
        viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
        variableModeId: null,
        role: "canvas",
        roots: [],
      },
    ],
  });
}

export function combinePageDocuments(
  docs: readonly DocumentState[],
  currentPageId: string | null,
): DocumentState | null {
  const [first] = docs;
  if (first === undefined) return null;
  const pages = docs.flatMap((doc) => doc.pages);
  const hasCurrent = pages.some((page) => page.id === currentPageId);
  return {
    ...first,
    pages,
    currentPageId: hasCurrent ? currentPageId : (pages[0]?.id ?? null),
  };
}
