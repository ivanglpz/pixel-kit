import { useState } from "react";

interface DraftValue {
  displayed: string;
  change: (next: string) => void;
  commit: () => void;
  discard: () => void;
}

export function useDraftValue(
  value: string,
  onCommit: (committed: string) => void,
): DraftValue {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    if (draft !== value) onCommit(draft);
  };

  const discard = () => setDraft(null);

  return { displayed: draft ?? value, change: setDraft, commit, discard };
}
