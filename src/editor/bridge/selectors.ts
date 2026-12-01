import {
  getCurrentPage,
  getNode,
  type PageState,
  type StoredNode,
} from "../core/document";
import { getCurrentViewPage } from "../core/components/view-page";
import { DEFAULT_NODE_PROPS } from "../core/factory";
import { pageHasBindings } from "../core/variables/resolve";
import { fontFamilyPatches } from "../core/fonts/font-weight";
import { dragDelta, toLocalDelta } from "../core/interaction/drag";
import {
  canRotateNodes,
  pickTransformableIds,
  planTransform,
} from "../core/interaction/transform";
import type { Command, SetPropsCommand } from "../core/commands/types";
import type { EditorSnapshot } from "../core/session";
import { displayLabel, KIND_LABELS } from "../core/labels";
import {
  NODE_KINDS,
  type NodeKind,
  type NodeProps,
  type Point,
} from "../core/types";
import { roundTo } from "../utils/format-number";

const NO_IDS: readonly string[] = [];
const LIVE_BOUNDS_PRECISION = 2;
const NO_PATCH: Partial<NodeProps> = {};
const ZERO_POINT: Point = { x: 0, y: 0 };

export const MIXED: unique symbol = Symbol("mixed");

export type MaybeMixed<Value> = Value | typeof MIXED;

export type PrimitivePropKey = {
  [Key in keyof NodeProps]: NodeProps[Key] extends
    | string
    | number
    | boolean
    | null
    ? Key
    : never;
}[keyof NodeProps];

export type LiveBoundsKey = "x" | "y" | "width" | "height" | "rotation";

interface LiveBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
}

export function selectPages(snapshot: EditorSnapshot): readonly PageState[] {
  return snapshot.doc.pages;
}

export function selectCurrentPage(snapshot: EditorSnapshot): PageState | null {
  return getCurrentViewPage(snapshot.doc, snapshot.caches);
}

export function selectCurrentPageHasBindings(
  snapshot: EditorSnapshot,
): boolean {
  const page = getCurrentPage(snapshot.doc);
  return page !== null && pageHasBindings(page);
}

export function selectEditingTextId(snapshot: EditorSnapshot): string | null {
  const { interaction } = snapshot;
  return interaction.kind === "text-edit" ? interaction.nodeId : null;
}

export function selectCurrentPageId(snapshot: EditorSnapshot): string | null {
  return snapshot.doc.currentPageId;
}

export function selectPageById(
  snapshot: EditorSnapshot,
  pageId: string,
): PageState | null {
  return snapshot.doc.pages.find((page) => page.id === pageId) ?? null;
}

export function selectPageColor(snapshot: EditorSnapshot): string | null {
  return getCurrentPage(snapshot.doc)?.color ?? null;
}

export function selectRootIds(snapshot: EditorSnapshot): readonly string[] {
  return getCurrentPage(snapshot.doc)?.rootIds ?? NO_IDS;
}

export function selectNodeById(
  snapshot: EditorSnapshot,
  nodeId: string,
): StoredNode | null {
  const page = getCurrentViewPage(snapshot.doc, snapshot.caches);
  return page === null ? null : getNode(page, nodeId);
}

export function selectSelectedIds(snapshot: EditorSnapshot): readonly string[] {
  return snapshot.selectedIds;
}

export function selectFirstSelectedId(snapshot: EditorSnapshot): string | null {
  return snapshot.selectedIds[0] ?? null;
}

export function isNodeSelected(
  snapshot: EditorSnapshot,
  nodeId: string,
): boolean {
  return snapshot.selectedIds.includes(nodeId);
}

function hasAncestor(
  page: PageState,
  node: StoredNode,
  ancestorId: string,
): boolean {
  if (node.parentId === null) return false;
  if (node.parentId === ancestorId) return true;
  const parent = getNode(page, node.parentId);
  return parent === null ? false : hasAncestor(page, parent, ancestorId);
}

export function hasSelectedDescendant(
  snapshot: EditorSnapshot,
  nodeId: string,
): boolean {
  const page = getCurrentViewPage(snapshot.doc, snapshot.caches);
  if (page === null) return false;
  return snapshot.selectedIds.some((selectedId) => {
    const selected = getNode(page, selectedId);
    return selected === null ? false : hasAncestor(page, selected, nodeId);
  });
}

export function selectTool(snapshot: EditorSnapshot): EditorSnapshot["tool"] {
  return snapshot.tool;
}

export function selectDrawConfig(
  snapshot: EditorSnapshot,
): EditorSnapshot["drawConfig"] {
  return snapshot.drawConfig;
}

function selectFirstSelectedNode(snapshot: EditorSnapshot): StoredNode | null {
  const firstId = snapshot.selectedIds[0] ?? null;
  return firstId === null ? null : selectNodeById(snapshot, firstId);
}

function selectedNodesOf(snapshot: EditorSnapshot): readonly StoredNode[] {
  const page = getCurrentViewPage(snapshot.doc, snapshot.caches);
  if (page === null) return [];
  return snapshot.selectedIds.flatMap((nodeId) => {
    const node = getNode(page, nodeId);
    return node === null ? [] : [node];
  });
}

function commonValue<Value>(
  nodes: readonly StoredNode[],
  read: (node: StoredNode) => Value,
  fallback: Value,
): MaybeMixed<Value> {
  const [firstNode, ...otherNodes] = nodes;
  if (firstNode === undefined) return fallback;
  const first = read(firstNode);
  return otherNodes.every((node) => read(node) === first) ? first : MIXED;
}

export function selectSelectedKind(snapshot: EditorSnapshot): NodeKind | null {
  return selectFirstSelectedNode(snapshot)?.kind ?? null;
}

export function selectSelectedCount(snapshot: EditorSnapshot): number {
  return snapshot.selectedIds.length;
}

function isSetProps(command: Command): command is SetPropsCommand {
  return command.kind === "setProps";
}

function transformPatches(
  snapshot: EditorSnapshot,
  page: PageState,
): readonly SetPropsCommand[] {
  const { interaction } = snapshot;
  if (interaction.kind !== "transform" || !interaction.hasMoved) return [];
  return planTransform(page, interaction).filter(isSetProps);
}

function dragOffset(
  snapshot: EditorSnapshot,
  page: PageState,
  node: StoredNode,
): Point {
  const { interaction } = snapshot;
  if (interaction.kind !== "drag" || !interaction.hasMoved) return ZERO_POINT;
  if (interaction.isCopy || !interaction.nodeIds.includes(node.id)) {
    return ZERO_POINT;
  }
  return toLocalDelta(page, node.parentId, dragDelta(interaction));
}

function liveBoundsOf(
  snapshot: EditorSnapshot,
  page: PageState,
  node: StoredNode,
  patches: readonly SetPropsCommand[],
): LiveBounds {
  const patch =
    patches.find((command) => command.nodeIds.includes(node.id))?.props ??
    NO_PATCH;
  const offset = dragOffset(snapshot, page, node);
  return {
    x: patch.x ?? node.props.x + offset.x,
    y: patch.y ?? node.props.y + offset.y,
    width: patch.width ?? node.props.width,
    height: patch.height ?? node.props.height,
    rotation: patch.rotation ?? node.props.rotation,
  };
}

function selectLiveBound(
  snapshot: EditorSnapshot,
  key: LiveBoundsKey,
): MaybeMixed<number> {
  const page = getCurrentPage(snapshot.doc);
  const nodes = selectedNodesOf(snapshot);
  if (page === null || nodes.length === 0) return DEFAULT_NODE_PROPS[key];
  const patches = transformPatches(snapshot, page);
  return commonValue(
    nodes,
    (node) =>
      roundTo(
        liveBoundsOf(snapshot, page, node, patches)[key],
        LIVE_BOUNDS_PRECISION,
      ),
    DEFAULT_NODE_PROPS[key],
  );
}

export function selectSelectedLiveX(
  snapshot: EditorSnapshot,
): MaybeMixed<number> {
  return selectLiveBound(snapshot, "x");
}

export function selectSelectedLiveY(
  snapshot: EditorSnapshot,
): MaybeMixed<number> {
  return selectLiveBound(snapshot, "y");
}

export function selectSelectedLiveWidth(
  snapshot: EditorSnapshot,
): MaybeMixed<number> {
  return selectLiveBound(snapshot, "width");
}

export function selectSelectedLiveHeight(
  snapshot: EditorSnapshot,
): MaybeMixed<number> {
  return selectLiveBound(snapshot, "height");
}

export function selectSelectedLiveRotation(
  snapshot: EditorSnapshot,
): MaybeMixed<number> {
  return selectLiveBound(snapshot, "rotation");
}

export function selectCanRotateSelected(snapshot: EditorSnapshot): boolean {
  const page = getCurrentPage(snapshot.doc);
  if (page === null) return false;
  const nodeIds = pickTransformableIds(page, snapshot.selectedIds);
  return nodeIds.length > 0 && canRotateNodes(page, nodeIds);
}

export function selectSelectedValue<Key extends PrimitivePropKey>(
  snapshot: EditorSnapshot,
  key: Key,
): MaybeMixed<NodeProps[Key]> {
  return commonValue(
    selectedNodesOf(snapshot),
    (node) => node.props[key],
    DEFAULT_NODE_PROPS[key],
  );
}

export const IMAGE_TEXT_KEYS = ["name", "src"] as const;
export type ImageTextKey = (typeof IMAGE_TEXT_KEYS)[number];

export function selectSelectedImageField(
  snapshot: EditorSnapshot,
  key: ImageTextKey,
): MaybeMixed<string> {
  return commonValue(
    selectedNodesOf(snapshot),
    (node) => node.props.image[key],
    DEFAULT_NODE_PROPS.image[key],
  );
}

export function selectSelectedKindsKey(snapshot: EditorSnapshot): string {
  const nodes = selectedNodesOf(snapshot);
  return NODE_KINDS.filter((kind) =>
    nodes.some((node) => node.kind === kind),
  ).join(",");
}

export const FONT_FAMILIES_KEY_SEPARATOR = "\n";

export function selectSelectedFontFamiliesKey(
  snapshot: EditorSnapshot,
): string {
  const families = selectedNodesOf(snapshot).map(
    (node) => node.props.fontFamily,
  );
  return [...new Set(families)].join(FONT_FAMILIES_KEY_SEPARATOR);
}

export function selectFontFamilyCommands(
  snapshot: EditorSnapshot,
  family: string,
): readonly SetPropsCommand[] {
  const pageId = snapshot.doc.currentPageId;
  if (pageId === null) return [];
  const nodes = selectedNodesOf(snapshot).map((node) => ({
    id: node.id,
    fontWeight: node.props.fontWeight,
  }));
  return fontFamilyPatches(family, nodes).map((patch) => ({
    kind: "setProps",
    pageId,
    nodeIds: patch.nodeIds,
    props: { fontFamily: family, fontWeight: patch.fontWeight },
  }));
}

export function selectSelectionTitle(snapshot: EditorSnapshot): string | null {
  const node = selectFirstSelectedNode(snapshot);
  if (node === null) return null;
  const label = displayLabel(node.props.label).trim();
  return label === "" ? KIND_LABELS[node.kind] : label;
}
