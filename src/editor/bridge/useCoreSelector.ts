import { useSyncExternalStore } from "react";
import type { EditorSnapshot } from "../core/session";
import type { Topic } from "../core/store";
import { useCore } from "./CoreContext";

export function useCoreSelector<Selected>(
  topic: Topic,
  select: (snapshot: EditorSnapshot) => Selected,
): Selected {
  const core = useCore();

  const subscribe = (listener: () => void) => core.subscribe(topic, listener);
  const getSelected = () => select(core.getSnapshot());

  return useSyncExternalStore(subscribe, getSelected, getSelected);
}
