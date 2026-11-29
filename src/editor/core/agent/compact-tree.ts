import { getNode, type PageState, type StoredNode } from "../document";
import { DEFAULT_NODE_PROPS } from "../factory";
import type { NodeKind } from "../types";
import type { VariableIndex } from "../variables/types";
import { AGENT_PROP_KEYS, type AgentPropKey } from "./prop-rules";
import { boundVariableName } from "./variable-refs";

const COORDINATE_DECIMALS = 100;
export const MAX_TREE_TEXT_LENGTH = 200;
const TRUNCATED_TEXT_MARK = "…";

const NODE_ROW_KEYS = ["label", "x", "y", "width", "height"] as const;

export interface CompactNodeRow {
  readonly id: string;
  readonly parent: string | null;
  readonly kind: NodeKind;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly childCount: number | null;
}

export interface CompactPropRow {
  readonly id: string;
  readonly prop: AgentPropKey;
  readonly value: string | number | boolean;
  readonly var: string | null;
}

export type TreeCut = "maxNodes" | "maxChars";

export interface CompactTreeLimits {
  readonly depth: number | null;
  readonly maxNodes: number;
  readonly maxChars: number;
}

export interface CompactTree {
  readonly nodes: readonly CompactNodeRow[];
  readonly props: readonly CompactPropRow[];
  readonly cutBy: TreeCut | null;
}

interface BudgetFill {
  readonly totalChars: number;
  readonly count: number;
  readonly isFull: boolean;
}

function roundCoordinate(value: number): number {
  return Math.round(value * COORDINATE_DECIMALS) / COORDINATE_DECIMALS;
}

function isNodeRowKey(key: AgentPropKey): boolean {
  return NODE_ROW_KEYS.some((rowKey) => rowKey === key);
}

function visit(
  page: PageState,
  ids: readonly string[],
  level: number,
  depth: number | null,
): readonly StoredNode[] {
  return ids.flatMap((id) => {
    const node = getNode(page, id);
    if (node === null) return [];
    const canDescend = depth === null || level + 1 < depth;
    return [
      node,
      ...(canDescend ? visit(page, node.children, level + 1, depth) : []),
    ];
  });
}

function toNodeRow(
  node: StoredNode,
  included: ReadonlySet<string>,
): CompactNodeRow {
  const isComplete = node.children.every((childId) => included.has(childId));
  return {
    id: node.id,
    parent: node.parentId,
    kind: node.kind,
    name: shortenText(node.props.label),
    x: roundCoordinate(node.props.x),
    y: roundCoordinate(node.props.y),
    w: roundCoordinate(node.props.width),
    h: roundCoordinate(node.props.height),
    childCount: isComplete ? null : node.children.length,
  };
}

function shortenText(text: string): string {
  return text.length > MAX_TREE_TEXT_LENGTH
    ? `${text.slice(0, MAX_TREE_TEXT_LENGTH)}${TRUNCATED_TEXT_MARK}`
    : text;
}

function toPropRows(
  node: StoredNode,
  variables: VariableIndex,
): readonly CompactPropRow[] {
  return AGENT_PROP_KEYS.flatMap((prop) => {
    if (isNodeRowKey(prop)) return [];
    const value = node.props[prop];
    const variable = boundVariableName(node.props, prop, variables);
    if (value === DEFAULT_NODE_PROPS[prop] && variable === null) return [];
    return [
      {
        id: node.id,
        prop,
        value: typeof value === "string" ? shortenText(value) : value,
        var: variable,
      },
    ];
  });
}

function estimateChars(node: StoredNode, variables: VariableIndex): number {
  return (
    JSON.stringify(toNodeRow(node, new Set())).length +
    JSON.stringify(toPropRows(node, variables)).length
  );
}

function countWithinBudget(
  nodes: readonly StoredNode[],
  maxChars: number,
  variables: VariableIndex,
): number {
  const fill = nodes.reduce<BudgetFill>(
    (current, node) => {
      if (current.isFull) return current;
      const totalChars = current.totalChars + estimateChars(node, variables);
      return totalChars > maxChars
        ? { ...current, isFull: true }
        : { totalChars, count: current.count + 1, isFull: false };
    },
    { totalChars: 0, count: 0, isFull: false },
  );
  return Math.max(1, fill.count);
}

function resolveCut(
  visitedCount: number,
  keptCount: number,
  maxNodes: number,
): TreeCut | null {
  if (keptCount < Math.min(visitedCount, maxNodes)) return "maxChars";
  if (visitedCount > maxNodes) return "maxNodes";
  return null;
}

export function toCompactTree(
  page: PageState,
  rootId: string | null,
  limits: CompactTreeLimits,
  variables: VariableIndex,
): CompactTree | null {
  if (rootId !== null && getNode(page, rootId) === null) return null;
  const startIds = rootId === null ? page.rootIds : [rootId];
  const visited = visit(page, startIds, 0, limits.depth);
  const candidates = visited.slice(0, limits.maxNodes);
  const kept = candidates.slice(
    0,
    countWithinBudget(candidates, limits.maxChars, variables),
  );
  const included = new Set(kept.map((node) => node.id));
  return {
    nodes: kept.map((node) => toNodeRow(node, included)),
    props: kept.flatMap((node) => toPropRows(node, variables)),
    cutBy: resolveCut(visited.length, kept.length, limits.maxNodes),
  };
}
