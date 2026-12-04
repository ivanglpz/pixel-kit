import { Pipette } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconButton } from "@/components/ui/icon-button";
import { useStore } from "@/hooks/useStore";
import { cn } from "@/lib/utils";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { selectPages } from "../../bridge/selectors";
import { SegmentedControl } from "../../sidebar/primitives/SegmentedControl";
import { TRANSPARENT_SWATCH } from "../../utils/color";
import {
  ensureVisible,
  hsvaToHex,
  hsvaToRgba,
  parseColor,
  rgbaToHsva,
  type Hsva,
  type Rgba,
} from "../../utils/color-model";
import { collectDocumentColors } from "../../utils/document-colors";
import { ColorArea } from "./ColorArea";
import { ColorFields, type ColorMode } from "./ColorFields";
import { ColorSlider } from "./ColorSlider";
import { ColorSwatches } from "./ColorSwatches";
import { recentColorsStore } from "./recent-colors";
import { useEyeDropper } from "./useEyeDropper";

interface ColorPickerPanelProps {
  readonly value: string;
  readonly onCommit: (value: string) => void;
}

interface PanelPartProps {
  readonly hsva: Hsva;
  readonly onChange: (next: Hsva) => void;
  readonly onCommit: (next: Hsva) => void;
}

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };
const HUE_MAX = 360;
const ALPHA_MAX = 100;
const DOCUMENT_COLOR_LIMIT = 16;
const HUE_TRACK =
  "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)";

function fromValue(value: string, hue: number): Hsva {
  return rgbaToHsva(parseColor(value) ?? WHITE, hue);
}

function HueSlider({ hsva, onChange, onCommit }: PanelPartProps) {
  const t = useTranslations("editor.colorPicker");

  return (
    <ColorSlider
      ariaLabel={t("hue")}
      value={hsva.h}
      max={HUE_MAX}
      valueText={`${Math.round(hsva.h)}°`}
      track={{ backgroundImage: HUE_TRACK }}
      thumbColor={`hsl(${hsva.h} 100% 50%)`}
      className=""
      onChange={(h) => onChange(ensureVisible({ ...hsva, h }))}
      onCommit={(h) => onCommit(ensureVisible({ ...hsva, h }))}
    />
  );
}

function OpacitySlider({ hsva, onChange, onCommit }: PanelPartProps) {
  const t = useTranslations("editor.colorPicker");
  const rgb = hsvaToRgba(hsva);
  const from = `rgb(${rgb.r} ${rgb.g} ${rgb.b} / 0)`;
  const to = `rgb(${rgb.r} ${rgb.g} ${rgb.b})`;

  return (
    <ColorSlider
      ariaLabel={t("opacity")}
      value={hsva.a * ALPHA_MAX}
      max={ALPHA_MAX}
      valueText={`${Math.round(hsva.a * ALPHA_MAX)}%`}
      track={{ backgroundImage: `linear-gradient(to right, ${from}, ${to})` }}
      thumbColor={hsvaToHex(hsva)}
      className={TRANSPARENT_SWATCH}
      onChange={(alpha) => onChange({ ...hsva, a: alpha / ALPHA_MAX })}
      onCommit={(alpha) => onCommit({ ...hsva, a: alpha / ALPHA_MAX })}
    />
  );
}

function ColorPreview({ color }: { readonly color: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative size-7 shrink-0 overflow-hidden rounded-full border border-edge",
        TRANSPARENT_SWATCH,
      )}
    >
      <span className="absolute inset-0" style={{ backgroundColor: color }} />
    </span>
  );
}

function ColorChannels(props: PanelPartProps) {
  const t = useTranslations("editor.colorPicker");
  const eyeDropper = useEyeDropper((color) =>
    props.onCommit(
      ensureVisible(rgbaToHsva({ ...color, a: props.hsva.a }, props.hsva.h)),
    ),
  );

  return (
    <div className="flex items-center gap-2.5">
      {eyeDropper.isSupported ? (
        <IconButton
          aria-label={t("eyedropper")}
          size="icon-sm"
          onClick={eyeDropper.pick}
        >
          <Pipette />
        </IconButton>
      ) : null}
      <ColorPreview color={hsvaToHex(props.hsva)} />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <HueSlider {...props} />
        <OpacitySlider {...props} />
      </div>
    </div>
  );
}

function ModeSwitch(props: {
  readonly mode: ColorMode;
  readonly onChange: (mode: ColorMode) => void;
}) {
  const t = useTranslations("editor.colorPicker");

  return (
    <SegmentedControl
      aria-label={t("format")}
      value={props.mode}
      options={[
        { value: "hex", label: t("modeHex"), icon: null },
        { value: "rgb", label: t("modeRgb"), icon: null },
        { value: "hsl", label: t("modeHsl"), icon: null },
      ]}
      onChange={props.onChange}
    />
  );
}

function PanelSwatches(props: {
  readonly hue: number;
  readonly onPick: (next: Hsva) => void;
}) {
  const t = useTranslations("editor.colorPicker");
  const recent = useStore(recentColorsStore);
  const pages = useCoreSelector("doc", selectPages);
  const documentColors = collectDocumentColors(pages, DOCUMENT_COLOR_LIMIT);
  const pick = (color: string) => props.onPick(fromValue(color, props.hue));

  return (
    <>
      <ColorSwatches title={t("recent")} colors={recent} onPick={pick} />
      <ColorSwatches
        title={t("document")}
        colors={documentColors}
        onPick={pick}
      />
    </>
  );
}

interface KeptColor {
  readonly hex: string;
  readonly hsva: Hsva;
}

function resolveHsva(value: string, kept: KeptColor | null): Hsva {
  if (kept !== null && kept.hex === value) return kept.hsva;
  return fromValue(value, kept === null ? 0 : kept.hsva.h);
}

export function ColorPickerPanel({ value, onCommit }: ColorPickerPanelProps) {
  const [mode, setMode] = useState<ColorMode>("hex");
  const [kept, setKept] = useState<KeptColor | null>(null);
  const [draft, setDraft] = useState<Hsva | null>(null);
  const hsva = draft ?? resolveHsva(value, kept);

  const commit = (next: Hsva) => {
    const hex = hsvaToHex(next);
    setDraft(null);
    setKept({ hex, hsva: next });
    onCommit(hex);
  };

  return (
    <div className="flex flex-col gap-3">
      <ColorArea hsva={hsva} onChange={setDraft} onCommit={commit} />
      <ColorChannels hsva={hsva} onChange={setDraft} onCommit={commit} />
      <ModeSwitch mode={mode} onChange={setMode} />
      <ColorFields mode={mode} hsva={hsva} onCommit={commit} />
      <PanelSwatches hue={hsva.h} onPick={commit} />
    </div>
  );
}
