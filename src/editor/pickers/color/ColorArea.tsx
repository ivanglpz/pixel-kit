import type { KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { ensureVisible, hsvaToHex, type Hsva } from "../../utils/color-model";
import { useDragSurface, type DragPoint } from "./useDragSurface";

interface ColorAreaProps {
  readonly hsva: Hsva;
  readonly onChange: (next: Hsva) => void;
  readonly onCommit: (next: Hsva) => void;
}

const PERCENT = 100;
const KEY_STEP = 1;
const KEY_STEP_LARGE = 10;
const AREA_GRADIENT =
  "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)";

function clampPercent(value: number): number {
  return Math.min(Math.max(value, 0), PERCENT);
}

function atPoint(hsva: Hsva, point: DragPoint): Hsva {
  return ensureVisible({
    ...hsva,
    s: point.x * PERCENT,
    v: (1 - point.y) * PERCENT,
  });
}

function keyOffset(event: KeyboardEvent<HTMLElement>): DragPoint | null {
  const step = event.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
  switch (event.key) {
    case "ArrowRight":
      return { x: step, y: 0 };
    case "ArrowLeft":
      return { x: -step, y: 0 };
    case "ArrowUp":
      return { x: 0, y: step };
    case "ArrowDown":
      return { x: 0, y: -step };
    default:
      return null;
  }
}

function nudged(hsva: Hsva, offset: DragPoint): Hsva {
  return ensureVisible({
    ...hsva,
    s: clampPercent(hsva.s + offset.x),
    v: clampPercent(hsva.v + offset.y),
  });
}

function AreaThumb({ hsva }: { readonly hsva: Hsva }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_1px_4px_rgb(0_0_0/0.4)]"
      style={{
        left: `${hsva.s}%`,
        top: `${PERCENT - hsva.v}%`,
        backgroundColor: hsvaToHex({ ...hsva, a: 1 }),
      }}
    />
  );
}

export function ColorArea({ hsva, onChange, onCommit }: ColorAreaProps) {
  const t = useTranslations("editor.colorPicker");
  const drag = useDragSurface(
    (point) => onChange(atPoint(hsva, point)),
    (point) => onCommit(atPoint(hsva, point)),
  );
  const valueText = t("areaValue", {
    saturation: Math.round(hsva.s),
    brightness: Math.round(hsva.v),
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const offset = keyOffset(event);
    if (offset === null) return;
    event.preventDefault();
    onCommit(nudged(hsva, offset));
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={t("area")}
      aria-valuemin={0}
      aria-valuemax={PERCENT}
      aria-valuenow={Math.round(hsva.s)}
      aria-valuetext={valueText}
      onKeyDown={handleKeyDown}
      {...drag}
      className="relative h-40 w-full shrink-0 cursor-crosshair touch-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
      style={{
        backgroundColor: `hsl(${hsva.h} 100% 50%)`,
        backgroundImage: AREA_GRADIENT,
      }}
    >
      <AreaThumb hsva={hsva} />
    </div>
  );
}
