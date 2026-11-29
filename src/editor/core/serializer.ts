import {
  createDocumentState,
  getNode,
  type DocumentState,
  type PageState,
  type StoredNode,
} from "./document";
import { PROJECT_MODE } from "./migrations";
import {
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

export function loadProject(raw: unknown): LoadResult {
  const parsed = parseProjectDocument(raw);
  if (parsed.kind === "invalid") return parsed;
  return {
    kind: "ok",
    doc: createDocumentState(parsed.project),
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
  const { label, isComponent, sourceShapeId, ...rest } = node.props;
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
      children,
    },
  };
}

function serializePage(page: PageState): SerializedPage {
  return {
    id: page.id,
    name: page.name,
    color: page.color,
    isVisible: page.isVisible,
    variableModeId: page.variableModeId,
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
    schemaVersion: doc.schemaVersion,
    [PROJECT_MODE]: {
      LIST: doc.pages.map(serializePage),
      ID: doc.currentPageId,
    },
  };
}

export function serializeProjectJson(doc: DocumentState): string {
  return JSON.stringify(serializeProject(doc));
}
