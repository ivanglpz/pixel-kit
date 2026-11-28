import type { NodeKind, NodeProps } from "../core/types";
import {
  selectSelectedCount,
  selectSelectedHeight,
  selectSelectedKind,
  selectSelectedProps,
  selectSelectedWidth,
  selectSelectedX,
  selectSelectedY,
} from "./selectors";
import { useCoreSelector } from "./useCoreSelector";

const SELECTED_NODE_TOPICS = ["doc", "selection"] as const;
const LIVE_POSITION_TOPICS = ["doc", "selection", "interaction"] as const;

export function useSelectedProps(): NodeProps {
  return useCoreSelector(SELECTED_NODE_TOPICS, selectSelectedProps);
}

export function useSelectedKind(): NodeKind | null {
  return useCoreSelector(SELECTED_NODE_TOPICS, selectSelectedKind);
}

export function useSelectedCount(): number {
  return useCoreSelector("selection", selectSelectedCount);
}

export function useSelectedX(): number {
  return useCoreSelector(LIVE_POSITION_TOPICS, selectSelectedX);
}

export function useSelectedY(): number {
  return useCoreSelector(LIVE_POSITION_TOPICS, selectSelectedY);
}

export function useSelectedWidth(): number {
  return useCoreSelector(LIVE_POSITION_TOPICS, selectSelectedWidth);
}

export function useSelectedHeight(): number {
  return useCoreSelector(LIVE_POSITION_TOPICS, selectSelectedHeight);
}
