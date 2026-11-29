import { getNode, type PageState } from "../document";
import { buildSpatialIndex, type Rect } from "../spatial-index";
import type { NodeKind } from "../types";
import { pickAgentProps, type AgentProps } from "./prop-rules";

export interface AgentNodeDetails {
  readonly id: string;
  readonly kind: NodeKind;
  readonly parentId: string | null;
  readonly childIds: readonly string[];
  readonly props: AgentProps;
  readonly worldBounds: Rect | null;
}

export interface AgentNodeLookup {
  readonly nodes: readonly AgentNodeDetails[];
  readonly missingIds: readonly string[];
}

export function describeNodes(
  page: PageState,
  nodeIds: readonly string[],
): AgentNodeLookup {
  const index = buildSpatialIndex(page);
  const uniqueIds = [...new Set(nodeIds)];
  return {
    nodes: uniqueIds.flatMap((id) => {
      const node = getNode(page, id);
      if (node === null) return [];
      return [
        {
          id: node.id,
          kind: node.kind,
          parentId: node.parentId,
          childIds: node.children,
          props: pickAgentProps(node.props),
          worldBounds: Object.hasOwn(index.byId, id)
            ? index.byId[id].bounds
            : null,
        },
      ];
    }),
    missingIds: uniqueIds.filter((id) => getNode(page, id) === null),
  };
}
