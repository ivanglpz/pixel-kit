import { useEffect, type RefObject } from "react";

export function useFocusAndSelectOnMount(
  inputRef: RefObject<HTMLInputElement | null>,
) {
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [inputRef]);
}
