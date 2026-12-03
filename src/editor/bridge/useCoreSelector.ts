import { IS_PRODUCTION } from "@/config/seo";
import { useRef, useSyncExternalStore } from "react";
import type { EditorSnapshot } from "../core/session";
import type { Topic } from "../core/store";
import { useCore } from "./CoreContext";
import { reportError } from "@/utils/report-error";

interface SelectionCache<Selected> {
  readonly snapshot: EditorSnapshot;
  readonly select: (snapshot: EditorSnapshot) => Selected;
  readonly selected: Selected;
}

function warnIfUnstable<Selected>(
  select: (snapshot: EditorSnapshot) => Selected,
  snapshot: EditorSnapshot,
  selected: Selected,
) {
  if (IS_PRODUCTION) return;
  if (Object.is(select(snapshot), selected)) return;
  reportError(
    "useCoreSelector: the selector returned a new reference for the same snapshot. Return primitives or references taken from the snapshot.",
  );
}

export function useCoreSelector<Selected>(
  topics: Topic | readonly Topic[],
  select: (snapshot: EditorSnapshot) => Selected,
): Selected {
  const core = useCore();
  const cacheRef = useRef<SelectionCache<Selected> | null>(null);

  const subscribe = (listener: () => void) => {
    const topicList = typeof topics === "string" ? [topics] : topics;
    const unsubscribers = topicList.map((topic) =>
      core.subscribe(topic, listener),
    );
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  };

  const getSelected = () => {
    const snapshot = core.getSnapshot();
    const cache = cacheRef.current;
    if (
      cache !== null &&
      cache.snapshot === snapshot &&
      cache.select === select
    ) {
      return cache.selected;
    }
    const selected = select(snapshot);
    warnIfUnstable(select, snapshot, selected);
    cacheRef.current = { snapshot, select, selected };
    return selected;
  };

  return useSyncExternalStore(subscribe, getSelected, getSelected);
}
