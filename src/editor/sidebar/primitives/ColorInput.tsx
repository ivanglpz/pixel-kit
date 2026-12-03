import { Clipboard, DropletOff } from "lucide-react";
import type { FocusEvent, KeyboardEvent } from "react";
import { toast } from "sonner";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";
import { MIXED, type MaybeMixed } from "../../bridge/selectors";
import { useDraftValue } from "./useDraftValue";
import { useInvalidFlash } from "../../hooks/useInvalidFlash";
import {
  formatColorLabel,
  parseColorInput,
  toPickerColor,
  TRANSPARENT,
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
  readonly pickerDraft: ColorDraft;
  readonly isTransparent: boolean;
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

export const TRANSPARENT_SWATCH =
  "bg-[repeating-conic-gradient(var(--color-gray-300)_0%_25%,transparent_0%_50%)] bg-[length:8px_8px]";

function selectOnFocus(event: FocusEvent<HTMLInputElement>) {
  event.currentTarget.select();
}

function formatTextDraft(value: MaybeMixed<string>): string {
  return value === MIXED ? "" : formatColorLabel(value);
}

function formatPickerDraft(value: MaybeMixed<string>): string {
  return value === MIXED ? "" : toPickerColor(value);
}

function useColorDrafts(
  value: MaybeMixed<string>,
  onCommit: (value: string) => void,
  flash: () => void,
) {
  const textDraft = useDraftValue(formatTextDraft(value), (text) => {
    const parsed = parseColorInput(text);
    if (parsed === null) {
      flash();
      return;
    }
    if (parsed !== value) onCommit(parsed);
  });
  const pickerDraft = useDraftValue(formatPickerDraft(value), onCommit);
  return { textDraft, pickerDraft };
}

function swatchClass(hasColor: boolean): string {
  return cn(
    "relative size-4 shrink-0 cursor-pointer overflow-hidden rounded-[4px] border border-edge",
    !hasColor && TRANSPARENT_SWATCH,
  );
}

function bindCommitOnClose(pickerDraft: ColorDraft) {
  return (element: HTMLInputElement | null) => {
    if (element === null) return;
    const handleClose = () => pickerDraft.commit();
    element.addEventListener("change", handleClose);
    return () => element.removeEventListener("change", handleClose);
  };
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
  const { textDraft, pickerDraft } = useColorDrafts(
    props.value,
    props.onCommit,
    flash,
  );
  const { "aria-label": ariaLabel, value, onCommit } = props;

  const isMixed = value === MIXED;
  const color = isMixed ? null : value;
  const isTransparent = color === TRANSPARENT;

  return (
    <div className={colorInputClass(isInvalid)}>
      <ColorSwatch
        ariaLabel={ariaLabel}
        pickerDraft={pickerDraft}
        isTransparent={isTransparent}
      />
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
  const { ariaLabel, pickerDraft, isTransparent } = props;
  const swatchColor =
    pickerDraft.displayed === "" ? null : pickerDraft.displayed;
  const filled = swatchColor !== null && !isTransparent;

  return (
    <label
      className={swatchClass(filled)}
      style={filled ? { backgroundColor: swatchColor } : undefined}
    >
      <input
        ref={bindCommitOnClose(pickerDraft)}
        type="color"
        aria-label={t("colorPicker", { label: ariaLabel })}
        value={swatchColor ?? "#ffffff"}
        onChange={(event) => pickerDraft.change(event.target.value)}
        onBlur={pickerDraft.commit}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </label>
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
