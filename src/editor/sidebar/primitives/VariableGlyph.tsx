import { Hash } from "lucide-react";
import { cn } from "@/lib/utils";
import { fontFamilyStack } from "../../constants/fonts";
import type { VariableType, VariableValue } from "../../variables";
import { TRANSPARENT_SWATCH } from "./ColorInput";

interface VariableGlyphProps {
  readonly type: VariableType;
  readonly value: VariableValue | null;
}

export function VariableGlyph({ type, value }: VariableGlyphProps) {
  if (type === "color") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "relative size-4 shrink-0 overflow-hidden rounded-sm ring-1 ring-edge ring-inset",
          TRANSPARENT_SWATCH,
        )}
      >
        {value?.kind === "color" ? (
          <span
            className="absolute inset-0"
            style={{ backgroundColor: value.value }}
          />
        ) : null}
      </span>
    );
  }
  if (type === "number") {
    return (
      <Hash aria-hidden="true" className="size-3.5 shrink-0 text-subtle" />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="w-4 shrink-0 text-center text-2xs text-subtle"
      style={
        value?.kind === "textStyle"
          ? {
              fontFamily: fontFamilyStack(value.value.fontFamily),
              fontWeight: value.value.fontWeight,
            }
          : undefined
      }
    >
      Aa
    </span>
  );
}
