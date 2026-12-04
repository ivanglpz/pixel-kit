import { Clipboard, DropletOff } from "lucide-react";
import type { FocusEvent, KeyboardEvent } from "react";
import { toast } from "sonner";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";
import { MIXED, type MaybeMixed } from "../../bridge/selectors";
import { useDraftValue } from "./useDraftValue";
import { useInvalidFlash } from "../../hooks/useInvalidFlash";
import { ColorPickerPopover } from "../../pickers/color/ColorPickerPopover";
import {
  formatColorLabel,
  parseColorInput,
  toPickerColor,
  TRANSPARENT,
  TRANSPARENT_SWATCH,
} from "../../utils/color";
import { useTranslations } from "next-intl";

interface ColorInputProps {
  readonly "aria-label": string;
  readonly value: MaybeMixed<string>;
  readonly onCommit: (value: string) => void;
}

type ColorDraft = ReturnType<typeof useDraftValue>;

interface ColorSwatchProps {
  readonly ariaLabel: string;
  readonly value: MaybeMixed<string>;
  readonly onCommit: (value: string) => void;
}

interface ColorTextFieldProps {
  readonly ariaLabel: string;
  readonly textDraft: ColorDraft;
  readonly isInvalid: boolean;
  readonly isMixed: boolean;
  readonly isTransparent: boolean;
}

interface ColorActionsProps {
  readonly color: string | null;
  readonly isTransparent: boolean;
  readonly onCommit: (value: string) => void;
}

function selectOnFocus(event: FocusEvent<HTMLInputElement>) {
  event.currentTarget.select();
}

function formatTextDraft(value: MaybeMixed<string>): string {
  return value === MIXED ? "" : formatColorLabel(value);
}

function useTextDraft(
  value: MaybeMixed<string>,
  onCommit: (value: string) => void,
  flash: () => void,
) {
  return useDraftValue(formatTextDraft(value), (text) => {
    const parsed = parseColorInput(text);
    if (parsed === null) {
      flash();
      return;
    }
    if (parsed !== value) onCommit(parsed);
  });
}

function colorInputClass(isInvalid: boolean) {
  return cn(
    "group flex h-7 min-w-0 items-center gap-1.5 rounded-md bg-field pl-1.5 pr-0.5 transition-colors duration-100 hover:bg-field-hover motion-reduce:transition-none",
    isInvalid
      ? "ring-2 ring-destructive/60"
      : "focus-within:ring-2 focus-within:ring-brand/60",
  );
}

export function ColorInput(props: ColorInputProps) {
  const { isInvalid, flash } = useInvalidFlash();
  const textDraft = useTextDraft(props.value, props.onCommit, flash);
  const { "aria-label": ariaLabel, value, onCommit } = props;

  const isMixed = value === MIXED;
  const color = isMixed ? null : value;
  const isTransparent = color === TRANSPARENT;

  return (
    <div className={colorInputClass(isInvalid)}>
      <ColorSwatch ariaLabel={ariaLabel} value={value} onCommit={onCommit} />
      <ColorTextField
        ariaLabel={ariaLabel}
        textDraft={textDraft}
        isInvalid={isInvalid}
        isMixed={isMixed}
        isTransparent={isTransparent}
      />
      {isMixed ? null : (
        <ColorActions
          color={color}
          isTransparent={isTransparent}
          onCommit={onCommit}
        />
      )}
    </div>
  );
}

function ColorTextField(props: ColorTextFieldProps) {
  const t = useTranslations("editor.fields");
  const { ariaLabel, textDraft, isInvalid, isMixed, isTransparent } = props;

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") textDraft.commit();
    if (event.key === "Escape") textDraft.discard();
  };

  return (
    <input
      type="text"
      autoComplete="off"
      spellCheck={false}
      aria-label={ariaLabel}
      aria-invalid={isInvalid}
      placeholder={isMixed ? t("mixed") : undefined}
      value={textDraft.displayed}
      onChange={(event) => textDraft.change(event.target.value)}
      onFocus={selectOnFocus}
      onBlur={textDraft.commit}
      onKeyDown={handleKeyDown}
      className={cn(
        "h-full min-w-0 flex-1 bg-transparent text-xs tabular-nums outline-none placeholder:text-subtle",
        isTransparent ? "text-subtle" : "text-text",
      )}
    />
  );
}

function ColorSwatch(props: ColorSwatchProps) {
  const t = useTranslations("editor.fields");
  const { ariaLabel, value, onCommit } = props;
  const color = value === MIXED ? null : value;
  const swatchColor =
    color === null || color === TRANSPARENT ? null : toPickerColor(color);

  return (
    <ColorPickerPopover value={color} onCommit={onCommit}>
      <button
        type="button"
        aria-label={t("colorPicker", { label: ariaLabel })}
        className={cn(
          "relative size-4 shrink-0 cursor-pointer overflow-hidden rounded-[4px] border border-edge outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
          TRANSPARENT_SWATCH,
        )}
      >
        {swatchColor === null ? null : (
          <span
            className="absolute inset-0"
            style={{ backgroundColor: swatchColor }}
          />
        )}
      </button>
    </ColorPickerPopover>
  );
}

function ColorActions(props: ColorActionsProps) {
  const t = useTranslations("editor.fields");
  const { color, isTransparent, onCommit } = props;

  const handleCopy = async () => {
    if (color === null) return;
    try {
      await navigator.clipboard.writeText(color);
      toast.success(t("colorCopied"));
    } catch {
      toast.error(t("colorCopyFailed"));
    }
  };

  return (
    <div className="flex shrink-0 items-center opacity-0 transition-opacity duration-100 focus-within:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none">
      <IconButton
        aria-label={t("copyColor")}
        size="icon-xs"
        onClick={handleCopy}
      >
        <Clipboard />
      </IconButton>
      <IconButton
        aria-label={t("setTransparent")}
        size="icon-xs"
        disabled={isTransparent}
        onClick={() => onCommit(TRANSPARENT)}
      >
        <DropletOff />
      </IconButton>
    </div>
  );
}
