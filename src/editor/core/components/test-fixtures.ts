import type { DocumentState, PageState, StoredNode } from "../document";
import type { NodeKind, NodeProps } from "../types";
import { makeDoc, makeNode, makePage } from "../variables/test-fixtures";
import type { InstanceOverride } from "./types";

export const LIBRARY_PAGE_ID = "library";
export const CANVAS_PAGE_ID = "canvas";
export const BUTTON_ID = "button";
export const LABEL_ID = "label";
export const INSTANCE_ID = "instance";

export function node(
  id: string,
  parentId: string | null,
  children: readonly string[],
  props: Partial<NodeProps>,
  kind: NodeKind = "FRAME",
): StoredNode {
  return makeNode(id, parentId, children, props, kind);
}

export function component(
  id: string,
  parentId: string | null,
  children: readonly string[],
  props: Partial<NodeProps>,
): StoredNode {
  return node(id, parentId, children, {
    ...props,
    component: { kind: "component", status: "active", variant: [] },
  });
}

export function instance(
  id: string,
  parentId: string | null,
  componentId: string | null,
  overrides: readonly InstanceOverride[],
  props: Partial<NodeProps> = {},
): StoredNode {
  return node(
    id,
    parentId,
    [],
    {
      width: 120,
      height: 40,
      ...props,
      instance: componentId === null ? null : { componentId, overrides },
    },
    "INSTANCE",
  );
}

export function libraryPage(nodes: readonly StoredNode[]): PageState {
  return { ...makePage(LIBRARY_PAGE_ID, nodes), role: "components" };
}

export function canvasPage(
  id: string,
  nodes: readonly StoredNode[],
): PageState {
  return makePage(id, nodes);
}

export function buttonNodes(text: string): readonly StoredNode[] {
  return [
    component(BUTTON_ID, null, [LABEL_ID], {
      width: 120,
      height: 40,
      fillColor: "#111111",
    }),
    node(
      LABEL_ID,
      BUTTON_ID,
      [],
      { text, fillColor: "#ffffff", x: 10, y: 10, width: 100, height: 20 },
      "TEXT",
    ),
  ];
}

export function documentOf(pages: readonly PageState[]): DocumentState {
  return { ...makeDoc(pages, []), currentPageId: pages.at(-1)?.id ?? null };
}

export function buttonDocument(
  overrides: readonly InstanceOverride[],
): DocumentState {
  return documentOf([
    libraryPage(buttonNodes("Buy")),
    canvasPage(CANVAS_PAGE_ID, [
      instance(INSTANCE_ID, null, BUTTON_ID, overrides, { x: 300, y: 200 }),
    ]),
  ]);
}

export function pageOf(doc: DocumentState, pageId: string): PageState {
  const page = doc.pages.find((candidate) => candidate.id === pageId);
  if (page === undefined) throw new Error(`missing page ${pageId}`);
  return page;
}

export function nodeOf(page: PageState, nodeId: string): StoredNode {
  const node = Object.hasOwn(page.nodes, nodeId)
    ? page.nodes[nodeId]
    : undefined;
  if (node === undefined) throw new Error(`missing node ${nodeId}`);
  return node;
}
