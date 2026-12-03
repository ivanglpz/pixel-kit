import {
  EMPTY_OVERLAY,
  type OverlayScene,
} from "../core/interaction/overlay-scene";
import type { RenderNode, SceneDiff, TextRenderNode } from "../core/scene";
import type { Viewport } from "../core/types";
import { createCell } from "./cell";
import { nodeBounds, type Bounds } from "./bounds";
import { hasSameIds, hiddenIdsOf } from "./hidden";
import type { RendererSize } from "./protocol";
import {
  buildRenderIndex,
  updateRenderIndex,
  type RenderIndex,
  type VisibleIds,
} from "./render-index";
import type { TextLine } from "./text-layout";

export type NodeMap = Readonly<Record<string, RenderNode>>;

export interface RendererState {
  readonly size: RendererSize;
  readonly viewport: Viewport;
  readonly overlay: OverlayScene;
  readonly hidden: VisibleIds | null;
  readonly previewNodes: NodeMap;
  readonly background: string;
  readonly rootIds: readonly string[];
  readonly nodes: NodeMap;
  readonly layouts: WeakMap<TextRenderNode, readonly TextLine[]>;
}

export interface StateStore {
  readonly get: () => RendererState;
  readonly set: (next: RendererState) => void;
}

export interface IndexCache {
  readonly get: (nodes: NodeMap) => RenderIndex;
  readonly reset: () => void;
  readonly update: (
    upserts: readonly RenderNode[],
    removes: readonly string[],
  ) => void;
}

const INITIAL_VIEWPORT: Viewport = {
  scale: { x: 1, y: 1 },
  position: { x: 0, y: 0 },
};

export function initialState(size: RendererSize): RendererState {
  return {
    size,
    viewport: INITIAL_VIEWPORT,
    overlay: EMPTY_OVERLAY,
    hidden: null,
    previewNodes: {},
    background: "#ffffff",
    rootIds: [],
    nodes: {},
    layouts: new WeakMap(),
  };
}

export function createStateStore(initial: RendererState): StateStore {
  const cell = createCell(initial);
  return { get: cell.get, set: (next) => cell.update(() => next) };
}

export function createIndexCache(): IndexCache {
  const cell = createCell<RenderIndex | null>(null);

  const get = (nodes: NodeMap): RenderIndex => {
    const cached = cell.get();
    if (cached !== null) return cached;
    const index = buildRenderIndex(nodes);
    cell.update(() => index);
    return index;
  };

  const update = (
    upserts: readonly RenderNode[],
    removes: readonly string[],
  ) => {
    cell.update((index) =>
      index === null ? null : updateRenderIndex(index, upserts, removes),
    );
  };

  return {
    get,
    reset: () => cell.update(() => null),
    update,
  };
}

function removeNodes(nodes: NodeMap, removes: readonly string[]): NodeMap {
  if (removes.length === 0) return nodes;
  const removed: Readonly<Record<string, true>> = Object.fromEntries(
    removes.map((id): [string, true] => [id, true]),
  );
  return Object.fromEntries(
    Object.entries(nodes).filter(([id]) => !Object.hasOwn(removed, id)),
  );
}

function mergeNodes(nodes: NodeMap, upserts: readonly RenderNode[]): NodeMap {
  return {
    ...nodes,
    ...Object.fromEntries(upserts.map((node) => [node.id, node])),
  };
}

function nodeOf(nodes: NodeMap, id: string): RenderNode | undefined {
  return Object.hasOwn(nodes, id) ? nodes[id] : undefined;
}

function previewNodesOf(nodes: NodeMap, overlay: OverlayScene): NodeMap {
  if (overlay.preview === null) return {};
  return {
    ...nodes,
    ...Object.fromEntries(overlay.preview.nodes.map((node) => [node.id, node])),
  };
}

export function withDiff(state: RendererState, diff: SceneDiff): RendererState {
  const base = diff.kind === "reset" ? {} : state.nodes;
  return {
    ...state,
    nodes: mergeNodes(removeNodes(base, diff.removes), diff.upserts),
    rootIds: diff.rootIds ?? state.rootIds,
    background: diff.background ?? state.background,
  };
}

export function withOverlay(
  state: RendererState,
  overlay: OverlayScene,
): RendererState {
  const hidden = hiddenIdsOf(state.nodes, overlay);
  return {
    ...state,
    overlay,
    previewNodes: previewNodesOf(state.nodes, overlay),
    hidden: hasSameIds(state.hidden, hidden) ? state.hidden : hidden,
  };
}

export function withFreshLayouts(state: RendererState): RendererState {
  return { ...state, layouts: new WeakMap() };
}

export function changedBounds(
  previous: NodeMap,
  diff: SceneDiff,
): readonly Bounds[] {
  const previousBounds = [
    ...diff.upserts.map((node) => node.id),
    ...diff.removes,
  ].flatMap((id) => {
    const node = nodeOf(previous, id);
    return node === undefined ? [] : [nodeBounds(node)];
  });
  return [...diff.upserts.map(nodeBounds), ...previousBounds];
}

export function hiddenChangedBounds(
  nodes: NodeMap,
  before: VisibleIds | null,
  after: VisibleIds | null,
): readonly Bounds[] {
  return [...Object.keys(before ?? {}), ...Object.keys(after ?? {})].flatMap(
    (id) => {
      const node = nodeOf(nodes, id);
      return node === undefined ? [] : [nodeBounds(node)];
    },
  );
}

export function imageUsersBounds(
  nodes: NodeMap,
  key: string,
): readonly Bounds[] {
  return Object.values(nodes)
    .filter(
      (node) =>
        (node.kind === "IMAGE" && node.src === key) ||
        (node.kind === "ICON" && node.source === key),
    )
    .map(nodeBounds);
}
