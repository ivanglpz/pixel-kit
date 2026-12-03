import { getNode, type PageState } from "../document";
import { buildSpatialIndex, type Rect } from "../spatial-index";
import type { NodeKind } from "../types";
import type { VariableIndex } from "../variables/types";
import { pickAgentProps, type AgentProps } from "./prop-rules";
import { describeBindings, type AgentBindingDetails } from "./variable-refs";

export interface AgentNodeDetails {
  readonly id: string;
  readonly kind: NodeKind;
  readonly parentId: string | null;
  readonly childIds: readonly string[];
  readonly props: AgentProps;
  readonly bindings: readonly AgentBindingDetails[];
  readonly worldBounds: Rect | null;
}

export interface AgentNodeLookup {
  readonly nodes: readonly AgentNodeDetails[];
  readonly missingIds: readonly string[];
  readonly skippedIds: readonly string[];
}

export interface AgentNodeLimits {
  readonly maxChars: number;
}

interface BudgetFill {
  readonly nodes: readonly AgentNodeDetails[];
  readonly skippedIds: readonly string[];
  readonly totalChars: number;
}

function toDetails(
  page: PageState,
  variables: VariableIndex,
  bounds: Readonly<Record<string, { readonly bounds: Rect }>>,
  id: string,
): readonly AgentNodeDetails[] {
  const node = getNode(page, id);
  if (node === null) return [];
  return [
    {
      id: node.id,
      kind: node.kind,
      parentId: node.parentId,
      childIds: node.children,
      props: pickAgentProps(node.props),
      bindings: describeBindings(node.props, variables, page.variableModeId),
      worldBounds: Object.hasOwn(bounds, id)
        ? (bounds[id]?.bounds ?? null)
        : null,
    },
  ];
}

function fillBudget(
  details: readonly AgentNodeDetails[],
  maxChars: number,
): BudgetFill {
  return details.reduce<BudgetFill>(
    (fill, detail) => {
      const totalChars = fill.totalChars + JSON.stringify(detail).length;
      const fits = fill.nodes.length === 0 || totalChars <= maxChars;
      return fits && fill.skippedIds.length === 0
        ? { ...fill, nodes: [...fill.nodes, detail], totalChars }
        : { ...fill, skippedIds: [...fill.skippedIds, detail.id] };
    },
    { nodes: [], skippedIds: [], totalChars: 0 },
  );
}

export function describeNodes(
  page: PageState,
  nodeIds: readonly string[],
  limits: AgentNodeLimits,
  variables: VariableIndex,
): AgentNodeLookup {
  const index = buildSpatialIndex(page);
  const uniqueIds = [...new Set(nodeIds)];
  const details = uniqueIds.flatMap((id) =>
    toDetails(page, variables, index.byId, id),
  );
  const fill = fillBudget(details, limits.maxChars);
  return {
    nodes: fill.nodes,
    missingIds: uniqueIds.filter((id) => getNode(page, id) === null),
    skippedIds: fill.skippedIds,
  };
}
