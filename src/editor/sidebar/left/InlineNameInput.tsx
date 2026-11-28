import { useEffect, useRef } from "react";

interface InlineNameInputProps {
  label: string;
  ariaLabel: string;
  onCommit: (label: string) => void;
  onClose: () => void;
}

export function InlineNameInput({
  label,
  ariaLabel,
  onCommit,
  onClose,
}: InlineNameInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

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
