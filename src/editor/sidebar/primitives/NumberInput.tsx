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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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

type NumberDraft = ReturnType<typeof useDraftValue>;

interface NumberTextFieldProps {
  readonly props: NumberInputProps;
  readonly draft: NumberDraft;
  readonly isInvalid: boolean;
  readonly disabled: boolean;
  readonly numericValue: number | null;
  readonly displayed: string;
  readonly placeholder: string | undefined;
}

interface NumberKeyContext {
  readonly draft: NumberDraft;
  readonly numericValue: number | null;
  readonly props: NumberInputProps;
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

function useNumberDraft(props: NumberInputProps) {
  const { isInvalid, flash } = useInvalidFlash();

  const draft = useDraftValue(
    formatNumberDraft(props.value, props.precision),
    (text) => commitNumberText(text, props, flash),
  );
  return { draft, isInvalid };
}

function commitNumberText(
  text: string,
  props: NumberInputProps,
  flash: () => void,
) {
  const { value, onCommit, min, max, precision } = props;
  const parsed = parseNumberInput(text);
  if (parsed === null) {
    flash();
    return;
  }
  const next = clampNumber(roundTo(parsed, precision), min, max);
  if (next !== value) onCommit(next);
}

function useNumberDisplay(
  props: NumberInputProps,
  draft: NumberDraft,
  scrubbedValue: number | null,
) {
  const t = useTranslations("editor.fields");
  const { value, precision, disabledLabel } = props;
  const disabled = disabledLabel !== null;
  const numericValue = value === MIXED ? null : value;
  const displayed = resolveDisplayed(
    disabled,
    scrubbedValue === null
      ? draft.displayed
      : formatNumber(scrubbedValue, precision),
  );
  const placeholder = resolvePlaceholder(
    disabled,
    disabledLabel,
    numericValue === null,
    t("mixed"),
  );
  return { disabled, numericValue, displayed, placeholder };
}

function keyDirection(key: string): 1 | -1 | null {
  if (key === "ArrowUp") return 1;
  if (key === "ArrowDown") return -1;
  return null;
}

const EMPTY_FIELD_STEP_ORIGIN = 0;

function stepOrigin(typed: number | null, current: number | null): number {
  if (typed !== null) return typed;
  return current === null ? EMPTY_FIELD_STEP_ORIGIN : current;
}

function stepFromKey(
  event: KeyboardEvent<HTMLInputElement>,
  direction: 1 | -1,
  context: NumberKeyContext,
) {
  const { draft, numericValue, props } = context;
  const { min, max, step, precision, onCommit } = props;
  event.preventDefault();
  const base = stepOrigin(parseNumberInput(draft.displayed), numericValue);
  const next = clampNumber(
    roundTo(base + direction * step * stepMultiplier(event), precision),
    min,
    max,
  );
  draft.discard();
  if (next !== numericValue) onCommit(next);
}

function handleNumberKey(
  event: KeyboardEvent<HTMLInputElement>,
  context: NumberKeyContext,
) {
  if (event.key === "Enter") {
    context.draft.commit();
    return;
  }
  if (event.key === "Escape") {
    context.draft.discard();
    return;
  }
  const direction = keyDirection(event.key);
  if (direction !== null) stepFromKey(event, direction, context);
}

function numberShellClass(
  isInvalid: boolean,
  isScrubbing: boolean,
  disabled: boolean,
): string {
  return cn(
    "flex h-7 min-w-0 items-center rounded-md bg-field transition-colors duration-100 hover:bg-field-hover motion-reduce:transition-none",
    isInvalid
      ? "ring-2 ring-destructive/60"
      : "focus-within:ring-2 focus-within:ring-brand/60",
    isScrubbing && "bg-brand-soft hover:bg-brand-soft",
    disabled && "pointer-events-none opacity-50",
  );
}

function useNumberScrub(props: NumberInputProps) {
  return useScrub({
    value: props.value === MIXED ? null : props.value,
    step: props.step,
    precision: props.precision,
    min: props.min,
    max: props.max,
    onCommit: props.onCommit,
  });
}

export function NumberInput(props: NumberInputProps) {
  const { draft, isInvalid } = useNumberDraft(props);
  const scrub = useNumberScrub(props);
  const display = useNumberDisplay(props, draft, scrub.scrubbedValue);
  const { label, unit } = props;
  const { disabled, numericValue } = display;
  const isScrubbing = scrub.scrubbedValue !== null;
  const canScrub = numericValue !== null && !disabled;

  return (
    <div className={numberShellClass(isInvalid, isScrubbing, disabled)}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            {...scrub.handlers}
            className={cn(
              "flex size-6 shrink-0 select-none items-center justify-center text-2xs font-medium text-subtle [&_svg]:size-3.5",
              canScrub && "cursor-ew-resize touch-none",
              isScrubbing && "text-brand",
            )}
          >
            {label}
          </span>
        </TooltipTrigger>
        <TooltipContent side="top">{props["aria-label"]}</TooltipContent>
      </Tooltip>
      <NumberTextField
        {...display}
        props={props}
        draft={draft}
        isInvalid={isInvalid}
      />
      {unit === null ? null : (
        <span className="shrink-0 select-none pr-2 text-2xs text-faint">
          {unit}
        </span>
      )}
    </div>
  );
}

function NumberTextField(args: NumberTextFieldProps) {
  const { props, draft, isInvalid, disabled, numericValue } = args;

  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      aria-label={props["aria-label"]}
      aria-invalid={isInvalid}
      placeholder={args.placeholder}
      disabled={disabled}
      value={args.displayed}
      onChange={(event) => draft.change(event.target.value)}
      onFocus={selectOnFocus}
      onBlur={draft.commit}
      onKeyDown={(event) =>
        handleNumberKey(event, { draft, numericValue, props })
      }
      className="h-full min-w-0 flex-1 bg-transparent px-1 text-xs tabular-nums text-text outline-none placeholder:text-subtle"
    />
  );
}
