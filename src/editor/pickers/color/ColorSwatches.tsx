import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { TRANSPARENT_SWATCH } from "../../utils/color";

interface ColorSwatchesProps {
  readonly title: string;
  readonly colors: readonly string[];
  readonly onPick: (color: string) => void;
}

export function ColorSwatches({ title, colors, onPick }: ColorSwatchesProps) {
  const t = useTranslations("editor.colorPicker");
  if (colors.length === 0) return null;

  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <h3 className="text-2xs font-medium text-subtle">{title}</h3>
      <div className="grid grid-cols-8 gap-1">
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            title={color.toUpperCase()}
            aria-label={t("useColor", { color: color.toUpperCase() })}
            onClick={() => onPick(color)}
            className={cn(
              "relative aspect-square overflow-hidden rounded-md border border-edge outline-none transition-transform duration-100 hover:scale-110 focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none",
              TRANSPARENT_SWATCH,
            )}
          >
            <span
              className="absolute inset-0"
              style={{ backgroundColor: color }}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
