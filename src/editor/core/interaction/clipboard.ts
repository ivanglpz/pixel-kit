import type { Command } from "../commands/types";
import { getNode, type PageState } from "../document";
import { placementOf, type Placement } from "../matrix";
import { getWorldMatrix, nodeToTree, topLevelIds } from "../tree";
import type { NodeTree } from "../types";

const PASTE_OFFSET = 20;
const TOKEN_PREFIX = "pixel-kit/nodes:";

export type ClipboardMode = "COPY" | "CUT";

export interface ClipboardItem {
  readonly tree: NodeTree;
  readonly parentId: string | null;
  readonly world: Placement;
}

export interface ClipboardEntry {
  readonly token: string;
  readonly mode: ClipboardMode;
  readonly items: readonly ClipboardItem[];
}

export interface ClipboardStore {
  readonly get: () => ClipboardEntry | null;
  readonly set: (entry: ClipboardEntry) => void;
}

export interface PastePlan {
  readonly commands: readonly Command[];
  readonly resultIds: readonly string[];
}

export function createClipboardStore(): ClipboardStore {
  // Único punto mutable: lo último copiado o cortado, compartido entre sesiones.
  const cell: { entry: ClipboardEntry | null } = { entry: null };
  return {
    get: () => cell.entry,
    set: (entry) => {
      cell.entry = entry;
    },
  };
}

export function createClipboardToken(id: string): string {
  return `${TOKEN_PREFIX}${id}`;
}

export function isClipboardToken(text: string): boolean {
  return text.startsWith(TOKEN_PREFIX);
}

export function captureClipboard(
  page: PageState,
  nodeIds: readonly string[],
  mode: ClipboardMode,
  token: string,
): ClipboardEntry | null {
  const items = topLevelIds(page, nodeIds).flatMap((id): ClipboardItem[] => {
    const tree = nodeToTree(page, id);
    const node = getNode(page, id);
    if (tree === null || node === null) return [];
    return [
      {
        tree,
        parentId: node.parentId,
        world: placementOf(getWorldMatrix(page, id)),
      },
    ];
  });
  return items.length === 0 ? null : { token, mode, items };
}

function renewIds(tree: NodeTree, createId: () => string): NodeTree {
  return {
    ...tree,
    id: createId(),
    children: tree.children.map((child) => renewIds(child, createId)),
  };
}

function hasFrame(page: PageState, parentId: string | null): boolean {
  if (parentId === null) return false;
  const parent = getNode(page, parentId);
  return (
    parent !== null &&
    parent.kind === "FRAME" &&
    parent.props.sourceShapeId === null
  );
}

function placeItem(
  page: PageState,
  item: ClipboardItem,
  mode: ClipboardMode,
  createId: () => string,
): { readonly node: NodeTree; readonly parentId: string | null } {
  const offset = mode === "COPY" ? PASTE_OFFSET : 0;
  const renewed = renewIds(item.tree, createId);
  const isNested = hasFrame(page, item.parentId);
  const origin = isNested ? item.tree.props : item.world;
  return {
    parentId: isNested ? item.parentId : null,
    node: {
      ...renewed,
      props: {
        ...renewed.props,
        x: origin.x + offset,
        y: origin.y + offset,
        rotation: origin.rotation,
      },
    },
  };
}

export function planPaste(
  page: PageState,
  entry: ClipboardEntry,
  createId: () => string,
): PastePlan {
  const placed = entry.items.map((item) =>
    placeItem(page, item, entry.mode, createId),
  );
  return {
    commands: placed.map(
      ({ node, parentId }): Command => ({
        kind: "createNode",
        pageId: page.id,
        parentId,
        index: null,
        node,
      }),
    ),
    resultIds: placed.map(({ node }) => node.id),
  };
}
