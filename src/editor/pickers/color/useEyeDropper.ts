import { parseColor, type Rgba } from "../../utils/color-model";

interface EyeDropperResult {
  readonly sRGBHex: string;
}

interface EyeDropperLike {
  readonly open: () => Promise<EyeDropperResult>;
}

export function isEyeDropperLike(value: unknown): value is EyeDropperLike {
  return (
    typeof value === "object" &&
    value !== null &&
    "open" in value &&
    typeof value.open === "function"
  );
}

function createEyeDropper(): EyeDropperLike | null {
  const constructor: unknown = Reflect.get(window, "EyeDropper");
  if (typeof constructor !== "function") return null;
  const instance: unknown = Reflect.construct(constructor, []);
  return isEyeDropperLike(instance) ? instance : null;
}

export function useEyeDropper(onPick: (color: Rgba) => void) {
  const isSupported = createEyeDropper() !== null;

  const pick = async () => {
    const dropper = createEyeDropper();
    if (dropper === null) return;
    try {
      const result = await dropper.open();
      const color = parseColor(result.sRGBHex);
      if (color !== null) onPick(color);
    } catch {
      return;
    }
  };

  return { isSupported, pick };
}
