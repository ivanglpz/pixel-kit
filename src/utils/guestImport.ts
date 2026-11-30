import {
  createDocumentState,
  documentToRows,
  isRecord,
  loadProject,
  parseNodeRow,
  rowsToPages,
  type DocumentState,
  type SerializedProject,
} from "@/editor/document";
import { canManageProjects } from "./organizationPermissions";
import { isOrganizationId } from "./organizationRoutes";
import type { OrganizationSummary } from "./organizations";

export const GUEST_IMPORT_MAX_NODES = 20_000;

export const GUEST_IMPORT_NAME_MAX_LENGTH = 120;

export const GUEST_IMPORT_FALLBACK_NAME = "Untitled";

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const DUPLICATE_KEY_CODE = 11000;

export interface GuestImportRequest {
  readonly importId: string;
  readonly organizationId: string;
  readonly name: string;
  readonly document: SerializedProject;
}

export interface GuestImportBody {
  readonly importId: string;
  readonly organizationId: string;
  readonly name: string;
  readonly doc: DocumentState;
  readonly droppedCount: number;
}

export type GuestImportInvalidReason =
  | "not-an-object"
  | "import-id"
  | "organization-id"
  | "document"
  | "pending-pages";

export type GuestImportParse =
  | { readonly kind: "valid"; readonly body: GuestImportBody }
  | { readonly kind: "invalid"; readonly reason: GuestImportInvalidReason }
  | { readonly kind: "too-large" };

export type ImportOutcome =
  | { readonly kind: "existing"; readonly projectId: string }
  | { readonly kind: "create" };

export function normalizeImportName(raw: unknown): string {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (trimmed === "") return GUEST_IMPORT_FALLBACK_NAME;
  return trimmed.slice(0, GUEST_IMPORT_NAME_MAX_LENGTH);
}

function countNodes(doc: DocumentState): number {
  return doc.pages.reduce(
    (total, page) => total + Object.keys(page.nodes).length,
    0,
  );
}

function dropUnreadableNodes(doc: DocumentState): DocumentState {
  const rows = documentToRows(doc);
  const nodes = rows.nodes.flatMap((row) => {
    const parsed = parseNodeRow(row);
    return parsed === null ? [] : [parsed];
  });
  if (nodes.length === rows.nodes.length) return doc;
  return createDocumentState({
    schemaVersion: doc.schemaVersion,
    currentPageId: doc.currentPageId,
    pages: rowsToPages({ pages: rows.pages, nodes }),
  });
}

export function parseGuestImportBody(
  raw: unknown,
  maxNodes: number,
): GuestImportParse {
  if (!isRecord(raw)) return { kind: "invalid", reason: "not-an-object" };
  if (typeof raw.importId !== "string" || !UUID_V4_PATTERN.test(raw.importId)) {
    return { kind: "invalid", reason: "import-id" };
  }
  if (!isOrganizationId(raw.organizationId)) {
    return { kind: "invalid", reason: "organization-id" };
  }
  const loaded = loadProject(raw.document);
  if (loaded.kind === "invalid" || loaded.doc.pages.length === 0) {
    return { kind: "invalid", reason: "document" };
  }
  if (loaded.doc.pages.some((page) => page.status !== "loaded")) {
    return { kind: "invalid", reason: "pending-pages" };
  }
  const nodeCount = countNodes(loaded.doc);
  if (nodeCount > maxNodes) return { kind: "too-large" };
  const doc = dropUnreadableNodes(loaded.doc);
  return {
    kind: "valid",
    body: {
      importId: raw.importId,
      organizationId: raw.organizationId,
      name: normalizeImportName(raw.name),
      doc,
      droppedCount: loaded.dropped.length + nodeCount - countNodes(doc),
    },
  };
}

export function resolveImportOutcome(
  existingProjectId: string | null,
): ImportOutcome {
  return existingProjectId === null
    ? { kind: "create" }
    : { kind: "existing", projectId: existingProjectId };
}

export function isDuplicateKeyError(error: unknown): boolean {
  return isRecord(error) && error.code === DUPLICATE_KEY_CODE;
}

export function resolveCreateRace(
  error: unknown,
  existingProjectId: string | null,
): ImportOutcome | null {
  if (!isDuplicateKeyError(error) || existingProjectId === null) return null;
  return resolveImportOutcome(existingProjectId);
}

export function orderImportOrganizations(
  organizations: readonly OrganizationSummary[],
  lastOrganizationId: string | null,
): readonly string[] {
  const editable = organizations
    .filter((organization) => canManageProjects(organization.role))
    .map((organization) => organization._id);
  const last = editable.filter((id) => id === lastOrganizationId);
  return [...last, ...editable.filter((id) => id !== lastOrganizationId)];
}
