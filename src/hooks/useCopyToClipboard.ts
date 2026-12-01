import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

const COPIED_RESET_MS = 2000;

export function useCopyToClipboard() {
  const t = useTranslations("toasts");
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

  const copyThen = (
    text: string,
    successMessage: string,
    onCopied: (() => void) | null,
  ) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      toast.error(t("copyFailed"));
      return;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => {
        showCopied();
        toast.success(successMessage);
        onCopied?.();
      })
      .catch(() => toast.error(t("copyFailed")));
  };

  const copy = (text: string, successMessage: string) =>
    copyThen(text, successMessage, null);

  useEffect(
    () => () => {
      if (resetTimerRef.current !== null) clearTimeout(resetTimerRef.current);
    },
    [],
  );

  return { isCopied, copy, copyThen };
}
