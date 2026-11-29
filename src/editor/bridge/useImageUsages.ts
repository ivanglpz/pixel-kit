import { useRef, useSyncExternalStore } from "react";
import { findImageUsages, type ImageUsage } from "../core/asset-usage";
import type { PageState } from "../core/document";
import { useCore } from "./CoreContext";

interface UsageCache {
  readonly nodesByPage: readonly PageState["nodes"][];
  readonly usages: ReadonlyMap<string, ImageUsage>;
}

function hasSameNodes(
  previous: readonly PageState["nodes"][],
  next: readonly PageState["nodes"][],
): boolean {
  return (
    previous.length === next.length &&
    previous.every((nodes, index) => nodes === next[index])
  );
}

export function useImageUsages(): ReadonlyMap<string, ImageUsage> {
  const core = useCore();
  const cacheRef = useRef<UsageCache | null>(null);

  const subscribe = (listener: () => void) => core.subscribe("doc", listener);

  const getUsages = () => {
    const { doc } = core.getSnapshot();
    const nodesByPage = doc.pages.map((page) => page.nodes);
    const cache = cacheRef.current;
    if (cache !== null && hasSameNodes(cache.nodesByPage, nodesByPage)) {
      return cache.usages;
    }
    const usages = findImageUsages(doc);
    cacheRef.current = { nodesByPage, usages };
    return usages;
  };

  return useSyncExternalStore(subscribe, getUsages, getUsages);
}
