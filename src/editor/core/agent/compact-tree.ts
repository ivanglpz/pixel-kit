import {
  findComponent,
  type ComponentIndex,
} from "../components/index-components";
import { resolveInstance } from "../components/resolve-instance";
import { getNode, type PageState, type StoredNode } from "../document";
import { DEFAULT_NODE_PROPS } from "../factory";
import type { NodeKind } from "../types";
import type { VariableIndex } from "../variables/types";
import { describeVariant } from "./component-listing";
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
  readonly component: string | null;
  readonly variant: string | null;
  readonly overrides: string | null;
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

export interface CompactTreeInstances {
  readonly index: ComponentIndex;
  readonly expand: boolean;
}

interface TreeEntry {
  readonly node: StoredNode;
  readonly parent: string | null;
  readonly childIds: readonly string[];
}

type NodeLookup = (id: string) => StoredNode | null;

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

function expansionOf(
  page: PageState,
  node: StoredNode,
  instances: CompactTreeInstances,
): Readonly<Record<string, StoredNode>> | null {
  if (!instances.expand || node.kind !== "INSTANCE") return null;
  return resolveInstance(instances.index, page, node).nodes;
}

function childIdsOf(
  node: StoredNode,
  expansion: Readonly<Record<string, StoredNode>> | null,
): readonly string[] {
  if (expansion === null) return node.children;
  const expanded = Object.hasOwn(expansion, node.id)
    ? expansion[node.id]
    : undefined;
  return expanded === undefined ? [] : expanded.children;
}

function visit(
  page: PageState,
  instances: CompactTreeInstances,
  lookup: NodeLookup,
  ids: readonly string[],
  parent: string | null,
  level: number,
  depth: number | null,
): readonly TreeEntry[] {
  return ids.flatMap((id) => {
    const node = lookup(id);
    if (node === null) return [];
    const expansion = expansionOf(page, node, instances);
    const childIds = childIdsOf(node, expansion);
    const childLookup: NodeLookup =
      expansion === null
        ? lookup
        : (childId) =>
            (Object.hasOwn(expansion, childId)
              ? expansion[childId]
              : undefined) ?? lookup(childId);
    const canDescend = depth === null || level + 1 < depth;
    return [
      { node, parent, childIds },
      ...(canDescend
        ? visit(
            page,
            instances,
            childLookup,
            childIds,
            node.id,
            level + 1,
            depth,
          )
        : []),
    ];
  });
}

function instanceColumns(
  node: StoredNode,
  instances: CompactTreeInstances,
): Pick<CompactNodeRow, "component" | "variant" | "overrides"> {
  const ref = node.kind === "INSTANCE" ? node.props.instance : null;
  if (ref === null) return { component: null, variant: null, overrides: null };
  const entry = findComponent(instances.index, ref.componentId);
  return {
    component: entry === null ? ref.componentId : entry.name,
    variant: entry === null ? null : describeVariant(entry.variant),
    overrides:
      ref.overrides.length === 0
        ? null
        : ref.overrides
            .map((override) => `${override.path}:${override.prop}`)
            .join(" "),
  };
}

function toNodeRow(
  entry: TreeEntry,
  included: ReadonlySet<string>,
  instances: CompactTreeInstances,
): CompactNodeRow {
  const { node } = entry;
  const isComplete = entry.childIds.every((childId) => included.has(childId));
  return {
    id: node.id,
    parent: entry.parent,
    kind: node.kind,
    name: shortenText(node.props.label),
    x: roundCoordinate(node.props.x),
    y: roundCoordinate(node.props.y),
    w: roundCoordinate(node.props.width),
    h: roundCoordinate(node.props.height),
    childCount: isComplete ? null : entry.childIds.length,
    ...instanceColumns(node, instances),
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

function estimateChars(
  entry: TreeEntry,
  variables: VariableIndex,
  instances: CompactTreeInstances,
): number {
  return (
    JSON.stringify(toNodeRow(entry, new Set(), instances)).length +
    JSON.stringify(toPropRows(entry.node, variables)).length
  );
}

function countWithinBudget(
  entries: readonly TreeEntry[],
  maxChars: number,
  variables: VariableIndex,
  instances: CompactTreeInstances,
): number {
  const fill = entries.reduce<BudgetFill>(
    (current, entry) => {
      if (current.isFull) return current;
      const totalChars =
        current.totalChars + estimateChars(entry, variables, instances);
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
  instances: CompactTreeInstances,
): CompactTree | null {
  const rootNode = rootId === null ? null : getNode(page, rootId);
  if (rootId !== null && rootNode === null) return null;
  const startIds = rootId === null ? page.rootIds : [rootId];
  const visited = visit(
    page,
    instances,
    (id) => getNode(page, id),
    startIds,
    rootNode === null ? null : rootNode.parentId,
    0,
    limits.depth,
  );
  const candidates = visited.slice(0, limits.maxNodes);
  const kept = candidates.slice(
    0,
    countWithinBudget(candidates, limits.maxChars, variables, instances),
  );
  const included = new Set(kept.map((entry) => entry.node.id));
  return {
    nodes: kept.map((entry) => toNodeRow(entry, included, instances)),
    props: kept.flatMap((entry) => toPropRows(entry.node, variables)),
    cutBy: resolveCut(visited.length, kept.length, limits.maxNodes),
  };
}
