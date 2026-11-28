import {
  useEffect,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { useDraftValue } from "../../components/useDraftValue";
import { useScrub } from "../../hooks/useScrub";
import { MIXED, type MaybeMixed } from "../../bridge/selectors";
import {
  clampNumber,
  formatNumber,
  parseNumberInput,
  roundTo,
} from "../../utils/format-number";
import { stepMultiplier } from "../../utils/scrub";

const INVALID_FLASH_MS = 600;

interface NumberInputProps {
  "aria-label": string;
  label: ReactNode;
  value: MaybeMixed<number>;
  onCommit: (value: number) => void;
  min: number | null;
  max: number | null;
  step: number;
  precision: number;
  unit: string | null;
}

function selectOnFocus(event: FocusEvent<HTMLInputElement>) {
  event.currentTarget.select();
}

export function NumberInput({
  "aria-label": ariaLabel,
  label,
  value,
  onCommit,
  min,
  max,
  step,
  precision,
  unit,
}: NumberInputProps) {
  const [isInvalid, setIsInvalid] = useState(false);

  const numericValue = value === MIXED ? null : value;

  const draft = useDraftValue(
    numericValue === null ? "" : formatNumber(numericValue, precision),
    (text) => {
      const parsed = parseNumberInput(text);
      if (parsed === null) {
        setIsInvalid(true);
        return;
      }
      const next = clampNumber(roundTo(parsed, precision), min, max);
      if (next !== numericValue) onCommit(next);
    },
  );
  const scrub = useScrub({
    value: numericValue,
    step,
    precision,
    min,
    max,
    onCommit,
  });

  const isScrubbing = scrub.scrubbedValue !== null;
  const canScrub = numericValue !== null;
  const displayed =
    scrub.scrubbedValue === null
      ? draft.displayed
      : formatNumber(scrub.scrubbedValue, precision);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      draft.commit();
      return;
    }
    if (event.key === "Escape") {
      draft.discard();
      return;
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const direction = event.key === "ArrowUp" ? 1 : -1;
    const base = parseNumberInput(draft.displayed) ?? numericValue ?? 0;
    const next = clampNumber(
      roundTo(base + direction * step * stepMultiplier(event), precision),
      min,
      max,
    );
    draft.discard();
    if (next !== numericValue) onCommit(next);
  };

  useEffect(() => {
    if (!isInvalid) return;
    const timeout = setTimeout(() => setIsInvalid(false), INVALID_FLASH_MS);
    return () => clearTimeout(timeout);
  }, [isInvalid]);

  return (
    <div
      className={cn(
        "flex h-7 min-w-0 items-center rounded-md bg-field transition-colors duration-100 hover:bg-field-hover motion-reduce:transition-none",
        isInvalid
          ? "ring-2 ring-destructive/60"
          : "focus-within:ring-2 focus-within:ring-brand/60",
        isScrubbing && "bg-brand-soft hover:bg-brand-soft",
      )}
    >
      <span
        aria-hidden="true"
        {...scrub.handlers}
        className={cn(
          "flex size-6 shrink-0 select-none items-center justify-center text-2xs font-medium text-subtle [&_svg]:size-3.5",
          canScrub && "cursor-ew-resize touch-none",
          isScrubbing && "text-brand",
        )}
      >
        {label}
      </span>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={ariaLabel}
        aria-invalid={isInvalid}
        placeholder={numericValue === null ? "Mixed" : undefined}
        value={displayed}
        onChange={(event) => draft.change(event.target.value)}
        onFocus={selectOnFocus}
        onBlur={draft.commit}
        onKeyDown={handleKeyDown}
        className="h-full min-w-0 flex-1 bg-transparent px-1 text-xs tabular-nums text-text outline-none placeholder:text-subtle"
      />
      {unit === null ? null : (
        <span className="shrink-0 pr-2 text-2xs text-faint">{unit}</span>
      )}
    </div>
  );
}
