import { useSyncExternalStore } from "react";
import type { EditorSnapshot } from "../core/session";
import type { Topic } from "../core/store";
import { useCore } from "./CoreContext";

export function useCoreSelector<Selected>(
  topics: Topic | readonly Topic[],
  select: (snapshot: EditorSnapshot) => Selected,
): Selected {
  const core = useCore();

  const subscribe = (listener: () => void) => {
    const topicList = typeof topics === "string" ? [topics] : topics;
    const unsubscribers = topicList.map((topic) =>
      core.subscribe(topic, listener),
    );
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  };
  const getSelected = () => select(core.getSnapshot());

  return useSyncExternalStore(subscribe, getSelected, getSelected);
}
