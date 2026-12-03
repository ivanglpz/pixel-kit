import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { Check, Copy } from "lucide-react";
import type { FocusEvent, ReactNode } from "react";

interface CopyFieldProps {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly copyLabel: string;
  readonly copiedMessage: string;
  readonly display: "input" | "code";
  readonly autoFocus: boolean;
  readonly onCopy: (() => void) | null;
}

function selectAll(event: FocusEvent<HTMLInputElement>) {
  event.currentTarget.select();
}

interface CodeDisplayProps {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly children: ReactNode;
}

function CodeDisplay({ id, label, value, children }: CodeDisplayProps) {
  return (
    <div className="relative">
      <pre
        id={id}
        aria-label={label}
        className="rounded-md bg-field p-3 pr-10 font-mono text-2xs whitespace-pre-wrap wrap-anywhere text-text"
      >
        {value}
      </pre>
      <div className="absolute top-1.5 right-1.5">{children}</div>
    </div>
  );
}

export function CopyField({
  id,
  label,
  value,
  copyLabel,
  copiedMessage,
  display,
  autoFocus,
  onCopy,
}: CopyFieldProps) {
  const { isCopied, copyThen } = useCopyToClipboard();

  const handleCopy = () => copyThen(value, copiedMessage, onCopy);

  const copyButton = (
    <IconButton aria-label={copyLabel} onClick={handleCopy}>
      {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    </IconButton>
  );

  if (display === "code") {
    return (
      <CodeDisplay id={id} label={label} value={value}>
        {copyButton}
      </CodeDisplay>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Input
        id={id}
        aria-label={label}
        readOnly
        value={value}
        autoFocus={autoFocus}
        onFocus={selectAll}
        className="h-8 font-mono text-xs md:text-xs"
      />
      {copyButton}
    </div>
  );
}
