import type { StoredNode } from "../core/document";
import { nodeTopic } from "../core/store";
import { selectNodeById } from "./selectors";
import { useCoreSelector } from "./useCoreSelector";

export function useNode(nodeId: string): StoredNode | null {
  return useCoreSelector(nodeTopic(nodeId), (snapshot) =>
    selectNodeById(snapshot, nodeId),
  );
}
