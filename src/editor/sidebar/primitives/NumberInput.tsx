import type { FocusEvent, KeyboardEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useDraftValue } from "./useDraftValue";
import { useInvalidFlash } from "../../hooks/useInvalidFlash";
import { useScrub } from "../../hooks/useScrub";
import { MIXED, type MaybeMixed } from "../../bridge/selectors";
import {
  clampNumber,
  formatNumber,
  parseNumberInput,
  roundTo,
} from "../../utils/format-number";
import { stepMultiplier } from "../../utils/scrub";
import { useTranslations } from "next-intl";

interface NumberInputProps {
  readonly "aria-label": string;
  readonly label: ReactNode;
  readonly value: MaybeMixed<number>;
  readonly onCommit: (value: number) => void;
  readonly min: number | null;
  readonly max: number | null;
  readonly step: number;
  readonly precision: number;
  readonly unit: string | null;
  readonly disabledLabel: string | null;
}

function resolveDisplayed(disabled: boolean, displayed: string): string {
  return disabled ? "" : displayed;
}

function resolvePlaceholder(
  disabled: boolean,
  disabledLabel: string | null,
  isMixed: boolean,
  mixedLabel: string,
): string | undefined {
  if (disabled) return disabledLabel === null ? undefined : disabledLabel;
  return isMixed ? mixedLabel : undefined;
}

function formatNumberDraft(
  value: MaybeMixed<number>,
  precision: number,
): string {
  return value === MIXED ? "" : formatNumber(value, precision);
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
  disabledLabel,
}: NumberInputProps) {
  const t = useTranslations("editor.fields");
  const { isInvalid, flash } = useInvalidFlash();

  const draft = useDraftValue(formatNumberDraft(value, precision), (text) => {
    const parsed = parseNumberInput(text);
    if (parsed === null) {
      flash();
      return;
    }
    const next = clampNumber(roundTo(parsed, precision), min, max);
    if (next !== value) onCommit(next);
  });
  const scrub = useScrub({
    value: value === MIXED ? null : value,
    step,
    precision,
    min,
    max,
    onCommit,
  });

  const disabled = disabledLabel !== null;
  const numericValue = value === MIXED ? null : value;
  const isScrubbing = scrub.scrubbedValue !== null;
  const canScrub = numericValue !== null && !disabled;
  const displayed = resolveDisplayed(
    disabled,
    scrub.scrubbedValue === null
      ? draft.displayed
      : formatNumber(scrub.scrubbedValue, precision),
  );
  const placeholder = resolvePlaceholder(
    disabled,
    disabledLabel,
    numericValue === null,
    t("mixed"),
  );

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
    // eslint-disable-next-line no-restricted-syntax -- an empty or mixed field has no number to step from, so arrow keys start at 0
    const base = parseNumberInput(draft.displayed) ?? numericValue ?? 0;
    const next = clampNumber(
      roundTo(base + direction * step * stepMultiplier(event), precision),
      min,
      max,
    );
    draft.discard();
    if (next !== numericValue) onCommit(next);
  };

  return (
    <div
      className={cn(
        "flex h-7 min-w-0 items-center rounded-md bg-field transition-colors duration-100 hover:bg-field-hover motion-reduce:transition-none",
        isInvalid
          ? "ring-2 ring-destructive/60"
          : "focus-within:ring-2 focus-within:ring-brand/60",
        isScrubbing && "bg-brand-soft hover:bg-brand-soft",
        disabled && "pointer-events-none opacity-50",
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
        placeholder={placeholder}
        disabled={disabled}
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
