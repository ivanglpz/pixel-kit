import type { Command } from "../commands/types";
import {
  findComponent,
  type ComponentIndex,
} from "../components/index-components";
import { materializeInstance } from "../components/materialize";
import { resolveInstance } from "../components/resolve-instance";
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
  readonly detached: Readonly<Record<string, NodeTree>>;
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
  const cell: { current: ClipboardEntry | null } = { current: null };
  return {
    get: () => cell.current,
    set: (entry) => {
      cell.current = entry;
    },
  };
}

export function createClipboardToken(id: string): string {
  return `${TOKEN_PREFIX}${id}`;
}

export function isClipboardToken(text: string): boolean {
  return text.startsWith(TOKEN_PREFIX);
}

function withoutComponentRoles(tree: NodeTree): NodeTree {
  return {
    ...tree,
    props:
      tree.props.component === null
        ? tree.props
        : { ...tree.props, component: null },
    children: tree.children.map(withoutComponentRoles),
  };
}

function instancesIn(tree: NodeTree): readonly NodeTree[] {
  const nested = tree.children.flatMap(instancesIn);
  return tree.kind === "INSTANCE" ? [tree, ...nested] : nested;
}

function detachedTree(
  index: ComponentIndex,
  page: PageState,
  instanceId: string,
): NodeTree | null {
  const instance = getNode(page, instanceId);
  if (instance === null) return null;
  const resolved = resolveInstance(index, page, instance);
  const idMap = Object.fromEntries(
    Object.keys(resolved.nodes)
      .filter((id) => id !== resolved.rootId)
      .map((id) => [id, id]),
  );
  const tree = materializeInstance(index, page, instance, idMap);
  return tree === null ? null : withoutComponentRoles(tree);
}

function detachedTrees(
  index: ComponentIndex,
  page: PageState,
  tree: NodeTree,
): Readonly<Record<string, NodeTree>> {
  return Object.fromEntries(
    instancesIn(tree).flatMap((instance) => {
      const detached = detachedTree(index, page, instance.id);
      return detached === null ? [] : [[instance.id, detached] as const];
    }),
  );
}

export function captureClipboard(
  page: PageState,
  index: ComponentIndex,
  nodeIds: readonly string[],
  mode: ClipboardMode,
  token: string,
): ClipboardEntry | null {
  const items = topLevelIds(page, nodeIds).flatMap((id): ClipboardItem[] => {
    const stored = nodeToTree(page, id);
    const node = getNode(page, id);
    if (stored === null || node === null) return [];
    const tree = withoutComponentRoles(stored);
    return [
      {
        tree,
        parentId: node.parentId,
        world: placementOf(getWorldMatrix(page, id)),
        detached: detachedTrees(index, page, tree),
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

function isLinkable(index: ComponentIndex, tree: NodeTree): boolean {
  const ref = tree.props.instance;
  return (
    ref !== null &&
    (index.pendingPageIds.length > 0 ||
      findComponent(index, ref.componentId) !== null)
  );
}

function relinkOrDetach(
  index: ComponentIndex,
  item: ClipboardItem,
  tree: NodeTree,
): NodeTree {
  const detached =
    tree.kind === "INSTANCE" &&
    !isLinkable(index, tree) &&
    Object.hasOwn(item.detached, tree.id)
      ? item.detached[tree.id]
      : undefined;
  if (detached !== undefined) {
    return {
      ...detached,
      id: tree.id,
      parentId: tree.parentId,
      props: {
        ...detached.props,
        x: tree.props.x,
        y: tree.props.y,
        rotation: tree.props.rotation,
      },
    };
  }
  return {
    ...tree,
    children: tree.children.map((child) => relinkOrDetach(index, item, child)),
  };
}

function placeItem(
  page: PageState,
  index: ComponentIndex,
  item: ClipboardItem,
  mode: ClipboardMode,
  createId: () => string,
): { readonly node: NodeTree; readonly parentId: string | null } {
  const offset = mode === "COPY" ? PASTE_OFFSET : 0;
  const renewed = renewIds(relinkOrDetach(index, item, item.tree), createId);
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
  index: ComponentIndex,
  entry: ClipboardEntry,
  createId: () => string,
): PastePlan {
  const placed = entry.items.map((item) =>
    placeItem(page, index, item, entry.mode, createId),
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
