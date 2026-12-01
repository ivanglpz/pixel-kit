import {
  createDocumentState,
  getNode,
  type DocumentState,
  type PageState,
  type PageStatus,
  type StoredNode,
} from "./document";
import { documentSchemaVersion } from "./components/version";
import { PROJECT_MODE } from "./migrations";
import {
  isRecord,
  parseProjectDocument,
  parseProjectJson,
  type DroppedNode,
  type InvalidReason,
} from "./schema";

export interface SerializedNode {
  readonly id: string;
  readonly state: Readonly<Record<string, unknown>>;
}

export interface SerializedPage {
  readonly id: string;
  readonly status: PageStatus;
  readonly rootIds: readonly string[];
  readonly name: string;
  readonly color: string;
  readonly isVisible: boolean;
  readonly variableModeId: string | null;
  readonly SHAPES: { readonly LIST: readonly SerializedNode[] };
  readonly VIEWPORT: {
    readonly SCALE: { readonly x: number; readonly y: number };
    readonly POSITION: { readonly x: number; readonly y: number };
  };
}

export interface SerializedProject {
  readonly schemaVersion: number;
  readonly [PROJECT_MODE]: {
    readonly LIST: readonly SerializedPage[];
    readonly ID: string | null;
  };
}

export type LoadResult =
  | {
      readonly kind: "ok";
      readonly doc: DocumentState;
      readonly dropped: readonly DroppedNode[];
    }
  | { readonly kind: "invalid"; readonly reason: InvalidReason };

interface PendingPageMarker {
  readonly id: string;
  readonly rootIds: readonly string[];
}

function readPendingMarker(raw: unknown): PendingPageMarker | null {
  if (!isRecord(raw) || raw.status !== "pending") return null;
  if (typeof raw.id !== "string" || !Array.isArray(raw.rootIds)) return null;
  const rootIds = raw.rootIds.filter(
    (id): id is string => typeof id === "string",
  );
  return rootIds.length === raw.rootIds.length ? { id: raw.id, rootIds } : null;
}

function readPendingMarkers(raw: unknown): readonly PendingPageMarker[] {
  const mode = isRecord(raw) ? raw[PROJECT_MODE] : null;
  const list = isRecord(mode) && Array.isArray(mode.LIST) ? mode.LIST : [];
  return list.flatMap((page: unknown) => {
    const marker = readPendingMarker(page);
    return marker === null ? [] : [marker];
  });
}

function markPending(
  page: PageState,
  markers: readonly PendingPageMarker[],
): PageState {
  const marker = markers.find((candidate) => candidate.id === page.id) ?? null;
  if (marker === null) return page;
  return { ...page, status: "pending", rootIds: marker.rootIds, nodes: {} };
}

export function loadProject(raw: unknown): LoadResult {
  const parsed = parseProjectDocument(raw);
  if (parsed.kind === "invalid") return parsed;
  const doc = createDocumentState(parsed.project);
  const markers = readPendingMarkers(raw);
  return {
    kind: "ok",
    doc: {
      ...doc,
      pages: doc.pages.map((page) => markPending(page, markers)),
    },
    dropped: parsed.dropped,
  };
}

export function loadProjectJson(text: string): LoadResult {
  const parsed = parseProjectJson(text);
  if (parsed.kind === "invalid") return parsed;
  return {
    kind: "ok",
    doc: createDocumentState(parsed.project),
    dropped: parsed.dropped,
  };
}

function serializeNode(page: PageState, node: StoredNode): SerializedNode {
  const { label, isComponent, sourceShapeId, component, instance, ...rest } =
    node.props;
  const children = node.children.flatMap((childId) => {
    const child = getNode(page, childId);
    return child === null ? [] : [serializeNode(page, child)];
  });
  return {
    id: node.id,
    state: {
      id: node.id,
      label,
      tool: node.kind,
      isComponent,
      parentId: node.parentId,
      sourceShapeId,
      ...rest,
      ...(component === null ? {} : { component }),
      ...(instance === null ? {} : { instance }),
      children,
    },
  };
}

function serializePage(page: PageState): SerializedPage {
  return {
    id: page.id,
    status: page.status,
    rootIds: page.rootIds,
    name: page.name,
    color: page.color,
    isVisible: page.isVisible,
    variableModeId: page.variableModeId,
    ...(page.role === "canvas" ? {} : { role: page.role }),
    SHAPES: {
      LIST: page.rootIds.flatMap((rootId) => {
        const root = getNode(page, rootId);
        return root === null ? [] : [serializeNode(page, root)];
      }),
    },
    VIEWPORT: {
      SCALE: page.viewport.scale,
      POSITION: page.viewport.position,
    },
  };
}

export function serializeProject(doc: DocumentState): SerializedProject {
  return {
    schemaVersion: documentSchemaVersion(doc),
    [PROJECT_MODE]: {
      LIST: doc.pages.map(serializePage),
      ID: doc.currentPageId,
    },
  };
}

export function serializeProjectJson(doc: DocumentState): string {
  return JSON.stringify(serializeProject(doc));
}
