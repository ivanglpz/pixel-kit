import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const COPIED_RESET_MS = 2000;
const COPY_FAILED_MESSAGE =
  "Couldn't copy. Select the text and copy it manually.";

export function useCopyToClipboard() {
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isCopied, setIsCopied] = useState(false);

  const showCopied = () => {
    if (resetTimerRef.current !== null) clearTimeout(resetTimerRef.current);
    setIsCopied(true);
    resetTimerRef.current = setTimeout(() => {
      resetTimerRef.current = null;
      setIsCopied(false);
    }, COPIED_RESET_MS);
  };

  const copy = (text: string, successMessage: string) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      toast.error(COPY_FAILED_MESSAGE);
      return;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => {
        showCopied();
        toast.success(successMessage);
      })
      .catch(() => toast.error(COPY_FAILED_MESSAGE));
  };

  useEffect(
    () => () => {
      if (resetTimerRef.current !== null) clearTimeout(resetTimerRef.current);
    },
    [],
  );

  return { isCopied, copy };
}
