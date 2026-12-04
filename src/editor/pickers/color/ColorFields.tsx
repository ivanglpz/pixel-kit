import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  hslaToHsva,
  hsvaToHex,
  hsvaToHsla,
  hsvaToRgba,
  parseColor,
  rgbaToHsva,
  type Hsva,
} from "../../utils/color-model";
import { useInvalidFlash } from "../../hooks/useInvalidFlash";
import { NumberInput } from "../../sidebar/primitives/NumberInput";
import { useDraftValue } from "../../sidebar/primitives/useDraftValue";

export type ColorMode = "hex" | "rgb" | "hsl";

interface ColorFieldsProps {
  readonly mode: ColorMode;
  readonly hsva: Hsva;
  readonly onCommit: (next: Hsva) => void;
}

interface ChannelProps {
  readonly name: string;
  readonly label: ReactNode;
  readonly value: number;
  readonly max: number;
  readonly onCommit: (value: number) => void;
}

interface FieldsProps {
  readonly hsva: Hsva;
  readonly onCommit: (next: Hsva) => void;
}

const PERCENT = 100;
const BYTE_MAX = 255;
const HUE_MAX = 360;
const ALPHA_PATTERN = /^#?([0-9a-f]{4}|[0-9a-f]{8})$/i;

function hexLabel(hsva: Hsva): string {
  return hsvaToHex({ ...hsva, a: 1 })
    .slice(1)
    .toUpperCase();
}

function Channel({ name, label, value, max, onCommit }: ChannelProps) {
  return (
    <NumberInput
      aria-label={name}
      label={label}
      value={value}
      min={0}
      max={max}
      step={1}
      precision={0}
      unit={null}
      disabledLabel={null}
      onCommit={onCommit}
    />
  );
}

function AlphaChannel({ hsva, onCommit }: FieldsProps) {
  const t = useTranslations("editor.colorPicker");
  return (
    <Channel
      name={t("opacity")}
      label={t("alphaShort")}
      value={Math.round(hsva.a * PERCENT)}
      max={PERCENT}
      onCommit={(alpha) => onCommit({ ...hsva, a: alpha / PERCENT })}
    />
  );
}

function HexField({ hsva, onCommit }: FieldsProps) {
  const t = useTranslations("editor.colorPicker");
  const { isInvalid, flash } = useInvalidFlash();
  const draft = useDraftValue(hexLabel(hsva), (text) => {
    const parsed = parseColor(text);
    if (parsed === null) {
      flash();
      return;
    }
    const alpha = ALPHA_PATTERN.test(text.trim()) ? parsed.a : hsva.a;
    onCommit(rgbaToHsva({ ...parsed, a: alpha }, hsva.h));
  });

  return (
    <input
      type="text"
      autoComplete="off"
      spellCheck={false}
      aria-label={t("hex")}
      aria-invalid={isInvalid}
      value={draft.displayed}
      onChange={(event) => draft.change(event.target.value)}
      onFocus={(event) => event.currentTarget.select()}
      onBlur={draft.commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") draft.commit();
        if (event.key === "Escape") draft.discard();
      }}
      className={cn(
        "col-span-3 h-7 min-w-0 rounded-md bg-field px-2 text-xs tabular-nums text-text outline-none transition-colors duration-100 hover:bg-field-hover focus:ring-2 focus:ring-brand/60 motion-reduce:transition-none",
        isInvalid && "ring-2 ring-destructive/60",
      )}
    />
  );
}

function RgbFields({ hsva, onCommit }: FieldsProps) {
  const t = useTranslations("editor.colorPicker");
  const rgba = hsvaToRgba(hsva);
  const commitRgb = (patch: Partial<typeof rgba>) =>
    onCommit(rgbaToHsva({ ...rgba, ...patch }, hsva.h));

  return (
    <>
      <Channel
        name={t("red")}
        label={t("redShort")}
        value={rgba.r}
        max={BYTE_MAX}
        onCommit={(r) => commitRgb({ r })}
      />
      <Channel
        name={t("green")}
        label={t("greenShort")}
        value={rgba.g}
        max={BYTE_MAX}
        onCommit={(g) => commitRgb({ g })}
      />
      <Channel
        name={t("blue")}
        label={t("blueShort")}
        value={rgba.b}
        max={BYTE_MAX}
        onCommit={(b) => commitRgb({ b })}
      />
    </>
  );
}

function HslFields({ hsva, onCommit }: FieldsProps) {
  const t = useTranslations("editor.colorPicker");
  const hsla = hsvaToHsla(hsva);
  const commitHsl = (patch: Partial<typeof hsla>) =>
    onCommit(hslaToHsva({ ...hsla, ...patch }));

  return (
    <>
      <Channel
        name={t("hue")}
        label={t("hueShort")}
        value={Math.round(hsla.h)}
        max={HUE_MAX}
        onCommit={(h) => commitHsl({ h })}
      />
      <Channel
        name={t("saturation")}
        label={t("saturationShort")}
        value={Math.round(hsla.s)}
        max={PERCENT}
        onCommit={(s) => commitHsl({ s })}
      />
      <Channel
        name={t("lightness")}
        label={t("lightnessShort")}
        value={Math.round(hsla.l)}
        max={PERCENT}
        onCommit={(l) => commitHsl({ l })}
      />
    </>
  );
}

function ModeFields({ mode, hsva, onCommit }: ColorFieldsProps) {
  switch (mode) {
    case "hex":
      return <HexField hsva={hsva} onCommit={onCommit} />;
    case "rgb":
      return <RgbFields hsva={hsva} onCommit={onCommit} />;
    case "hsl":
      return <HslFields hsva={hsva} onCommit={onCommit} />;
  }
}

export function ColorFields(props: ColorFieldsProps) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      <ModeFields {...props} />
      <AlphaChannel hsva={props.hsva} onCommit={props.onCommit} />
    </div>
  );
}
