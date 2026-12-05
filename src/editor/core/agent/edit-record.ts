import { getNode, getPage, isPagePending } from "../document";
import type { DocumentState, PageState, StoredNode } from "../document";
import type { NodeChange, Patch } from "../history";
import type { ProjectOp } from "../ops";
import { parseNodeRow, toNodeRow, type NodeRow } from "../records";
import { isRecord } from "../schema";

export const MAX_AGENT_EDIT_IDS = 400;
export const MAX_AGENT_EDIT_UNDO_NODES = 1500;

export interface AgentEditUndoNode {
  readonly id: string;
  readonly row: NodeRow | null;
}

export interface AgentEditUndo {
  readonly pageId: string;
  readonly rootIdsBefore: readonly string[];
  readonly nodes: readonly AgentEditUndoNode[];
}

export interface AgentEditCapture {
  readonly pageId: string | null;
  readonly changedIds: readonly string[];
  readonly undo: AgentEditUndo | null;
}

function unique(ids: readonly string[]): readonly string[] {
  return ids.filter((id, index) => ids.indexOf(id) === index);
}

function pageIdOf(op: ProjectOp): string {
  switch (op.kind) {
    case "upsertPage":
      return op.page.pageId;
    case "deletePage":
      return op.pageId;
    case "upsertNode":
      return op.node.pageId;
    case "deleteNode":
      return op.pageId;
  }
}

function touchedNodeIds(ops: readonly ProjectOp[]): readonly string[] {
  return unique(
    ops.flatMap((op) => {
      if (op.kind === "upsertNode") return [op.node.nodeId];
      return op.kind === "deleteNode" ? [op.nodeId] : [];
    }),
  );
}

function upsertedNodeIds(ops: readonly ProjectOp[]): readonly string[] {
  return unique(
    ops.flatMap((op) => (op.kind === "upsertNode" ? [op.node.nodeId] : [])),
  );
}

function isStructural(saved: DocumentState, ops: readonly ProjectOp[]) {
  return ops.some(
    (op) =>
      op.kind === "deletePage" ||
      (op.kind === "upsertPage" && getPage(saved, op.page.pageId) === null),
  );
}

function buildUndo(
  saved: DocumentState,
  pageId: string,
  nodeIds: readonly string[],
): AgentEditUndo | null {
  const page = getPage(saved, pageId);
  if (page === null || isPagePending(page)) return null;
  if (nodeIds.length === 0 || nodeIds.length > MAX_AGENT_EDIT_UNDO_NODES) {
    return null;
  }
  return {
    pageId,
    rootIdsBefore: page.rootIds,
    nodes: nodeIds.map((id) => {
      const node = getNode(page, id);
      return { id, row: node === null ? null : toNodeRow(pageId, node) };
    }),
  };
}

export function buildAgentEdit(
  saved: DocumentState,
  ops: readonly ProjectOp[],
): AgentEditCapture {
  const pageIds = unique(ops.map(pageIdOf));
  const [onlyPageId] = pageIds;
  const pageId = pageIds.length === 1 ? (onlyPageId ?? null) : null;
  const changedIds = upsertedNodeIds(ops).slice(0, MAX_AGENT_EDIT_IDS);
  const canUndo = pageId !== null && !isStructural(saved, ops);
  return {
    pageId,
    changedIds,
    undo: canUndo ? buildUndo(saved, pageId, touchedNodeIds(ops)) : null,
  };
}

function readIds(value: unknown): readonly string[] | null {
  if (!Array.isArray(value)) return null;
  const ids = value.filter((item): item is string => typeof item === "string");
  return ids.length === value.length ? ids : null;
}

function readUndoNode(raw: unknown): AgentEditUndoNode | null {
  if (!isRecord(raw) || typeof raw.id !== "string") return null;
  if (raw.row === null) return { id: raw.id, row: null };
  const row = parseNodeRow(raw.row);
  return row === null ? null : { id: raw.id, row };
}

export function parseAgentEditUndo(raw: unknown): AgentEditUndo | null {
  if (!isRecord(raw) || typeof raw.pageId !== "string") return null;
  const rootIdsBefore = readIds(raw.rootIdsBefore);
  if (rootIdsBefore === null || !Array.isArray(raw.nodes)) return null;
  const nodes = raw.nodes.map(readUndoNode);
  const valid = nodes.flatMap((node) => (node === null ? [] : [node]));
  if (valid.length !== nodes.length) return null;
  return { pageId: raw.pageId, rootIdsBefore, nodes: valid };
}

function restoredNode(row: NodeRow): StoredNode {
  return {
    id: row.nodeId,
    kind: row.kind,
    parentId: row.parentId,
    children: row.children,
    props: row.props,
    version: 0,
  };
}

export function undoPatchFor(
  page: PageState,
  undo: AgentEditUndo,
): Patch | null {
  if (page.id !== undo.pageId || isPagePending(page)) return null;
  const nodes = undo.nodes
    .map(
      (entry): NodeChange => ({
        id: entry.id,
        before: getNode(page, entry.id),
        after: entry.row === null ? null : restoredNode(entry.row),
      }),
    )
    .filter((change) => change.before !== null || change.after !== null);
  return {
    pageId: page.id,
    nodes,
    rootIdsBefore: page.rootIds,
    rootIdsAfter: undo.rootIdsBefore,
  };
}

export function topmostMarkIds(
  page: PageState,
  ids: readonly string[],
): readonly string[] {
  const present = unique(ids).filter((id) => getNode(page, id) !== null);
  return present.filter((id) => {
    const node = getNode(page, id);
    return (
      node !== null &&
      (node.parentId === null || !present.includes(node.parentId))
    );
  });
}
