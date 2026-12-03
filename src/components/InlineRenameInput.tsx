import { cn } from "@/lib/utils";
import { useRef } from "react";
import { useFocusAndSelectOnMount } from "@/hooks/useFocusAndSelectOnMount";

type InlineRenameVariant = "boxed" | "underline";

const VARIANT_CLASS: Record<InlineRenameVariant, string> = {
  boxed: "rounded-sm border border-brand bg-field px-1",
  underline: "rounded-none border-0 border-b border-brand bg-transparent px-0",
};

interface InlineRenameInputProps {
  readonly label: string;
  readonly ariaLabel: string;
  readonly onCommit: (label: string) => void;
  readonly onClose: () => void;
  readonly variant?: InlineRenameVariant;
}

export function InlineRenameInput({
  label,
  ariaLabel,
  onCommit,
  onClose,
  variant = "boxed",
}: InlineRenameInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelledRef = useRef(false);

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const nextLabel = event.currentTarget.value.trim();
    const isCommit =
      !cancelledRef.current && nextLabel !== "" && nextLabel !== label;
    if (isCommit) onCommit(nextLabel);
    onClose();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") cancelledRef.current = true;
    if (event.key === "Enter" || event.key === "Escape") {
      event.currentTarget.blur();
    }
  };

  useFocusAndSelectOnMount(inputRef);

  return (
    <input
      ref={inputRef}
      type="text"
      aria-label={ariaLabel}
      defaultValue={label}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      className={cn(
        "h-5 min-w-0 flex-1 text-xs text-text outline-none",
        VARIANT_CLASS[variant],
      )}
    />
  );
}
