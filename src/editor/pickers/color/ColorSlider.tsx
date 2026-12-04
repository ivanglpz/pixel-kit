import type { CSSProperties, KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { useDragSurface } from "./useDragSurface";

interface ColorSliderProps {
  readonly ariaLabel: string;
  readonly value: number;
  readonly max: number;
  readonly valueText: string;
  readonly track: CSSProperties;
  readonly thumbColor: string;
  readonly className: string;
  readonly onChange: (value: number) => void;
  readonly onCommit: (value: number) => void;
}

const KEY_STEP = 1;
const KEY_STEP_LARGE = 10;
const THUMB_SHADOW =
  "shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_1px_4px_rgb(0_0_0/0.4)]";

function clampTo(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max);
}

function keyTarget(
  event: KeyboardEvent<HTMLElement>,
  value: number,
  max: number,
): number | null {
  const step = event.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
  switch (event.key) {
    case "ArrowRight":
    case "ArrowUp":
      return clampTo(value + step, max);
    case "ArrowLeft":
    case "ArrowDown":
      return clampTo(value - step, max);
    case "PageUp":
      return clampTo(value + KEY_STEP_LARGE, max);
    case "PageDown":
      return clampTo(value - KEY_STEP_LARGE, max);
    case "Home":
      return 0;
    case "End":
      return max;
    default:
      return null;
  }
}

function SliderThumb(props: { readonly left: number; readonly color: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white",
        THUMB_SHADOW,
      )}
      style={{ left: `${props.left}%`, backgroundColor: props.color }}
    />
  );
}

export function ColorSlider(props: ColorSliderProps) {
  const drag = useDragSurface(
    (point) => props.onChange(point.x * props.max),
    (point) => props.onCommit(point.x * props.max),
  );
  const { ariaLabel, value, max, valueText, track } = props;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = keyTarget(event, value, max);
    if (target === null) return;
    event.preventDefault();
    props.onCommit(target);
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-valuetext={valueText}
      onKeyDown={handleKeyDown}
      {...drag}
      className={cn(
        "relative h-3 w-full cursor-pointer touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
        props.className,
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-full"
        style={track}
      />
      <SliderThumb left={(value / max) * 100} color={props.thumbColor} />
    </div>
  );
}
