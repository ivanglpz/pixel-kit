import type { DocumentState, PageState, StoredNode } from "../document";
import { DEFAULT_NODE_PROPS } from "../factory";
import type { NodeKind, NodeProps } from "../types";
import { buildVariableIndex } from "./resolve";
import type {
  Variable,
  VariableCollection,
  VariableType,
  VariableValue,
} from "./types";

export const LIGHT_MODE_ID = "mode-light";
export const DARK_MODE_ID = "mode-dark";
export const COLLECTION_ID = "collection-1";
export const ORGANIZATION_ID = "organization-1";

export function color(value: string): VariableValue {
  return { kind: "color", value };
}

export function amount(value: number): VariableValue {
  return { kind: "number", value };
}

export function makeVariable(
  id: string,
  name: string,
  type: VariableType,
  values: Readonly<Record<string, VariableValue>>,
): Variable {
  return { id, name, type, values, deletedAt: null };
}

export function makeCollection(
  variables: readonly Variable[],
): VariableCollection {
  return {
    id: COLLECTION_ID,
    organizationId: ORGANIZATION_ID,
    name: "Tokens",
    modes: [
      { id: LIGHT_MODE_ID, name: "Light" },
      { id: DARK_MODE_ID, name: "Dark" },
    ],
    defaultModeId: LIGHT_MODE_ID,
    variables,
    rev: 1,
  };
}

export function makeNode(
  id: string,
  parentId: string | null,
  children: readonly string[],
  props: Partial<NodeProps>,
  kind: NodeKind = "FRAME",
): StoredNode {
  return {
    id,
    kind,
    parentId,
    children,
    version: 0,
    props: { ...DEFAULT_NODE_PROPS, label: id, ...props },
  };
}

export function makePage(
  id: string,
  nodes: readonly StoredNode[],
  variableModeId: string | null = null,
): PageState {
  return {
    id,
    status: "loaded",
    name: id,
    color: "#242424",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId,
    role: "canvas",
    rootIds: nodes
      .filter((node) => node.parentId === null)
      .map((node) => node.id),
    nodes: Object.fromEntries(nodes.map((node) => [node.id, node])),
  };
}

export function makeDoc(
  pages: readonly PageState[],
  collections: readonly VariableCollection[],
): DocumentState {
  const [firstPage] = pages;
  if (firstPage === undefined) throw new Error("makeDoc needs a page");
  return {
    schemaVersion: 3,
    pages,
    currentPageId: firstPage.id,
    version: 0,
    savedVersion: 0,
    dirty: [],
    variables: buildVariableIndex(collections),
  };
}
