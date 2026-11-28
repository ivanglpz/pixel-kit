import type { NodeKind, NodeProps } from "../core/types";
import {
  selectSelectedCount,
  selectSelectedKind,
  selectSelectedProps,
} from "./selectors";
import { useCoreSelector } from "./useCoreSelector";

const SELECTED_NODE_TOPICS = ["doc", "selection"] as const;

export function useSelectedProps(): NodeProps {
  return useCoreSelector(SELECTED_NODE_TOPICS, selectSelectedProps);
}

export function useSelectedKind(): NodeKind | null {
  return useCoreSelector(SELECTED_NODE_TOPICS, selectSelectedKind);
}

export function useSelectedCount(): number {
  return useCoreSelector("selection", selectSelectedCount);
}
