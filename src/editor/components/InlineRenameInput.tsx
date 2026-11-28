import { useRef } from "react";
import { useFocusAndSelectOnMount } from "../hooks/useFocusAndSelectOnMount";

interface InlineRenameInputProps {
  label: string;
  ariaLabel: string;
  onCommit: (label: string) => void;
  onClose: () => void;
}

export function InlineRenameInput({
  label,
  ariaLabel,
  onCommit,
  onClose,
}: InlineRenameInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useFocusAndSelectOnMount(inputRef);

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const nextLabel = event.currentTarget.value.trim();
    if (nextLabel !== "" && nextLabel !== label) onCommit(nextLabel);
    onClose();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") event.currentTarget.value = label;
    if (event.key === "Enter" || event.key === "Escape") {
      event.currentTarget.blur();
    }
  };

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
      className="h-5 min-w-0 flex-1 rounded-sm border border-brand bg-field px-1 text-xs text-text outline-none"
    />
  );
}
