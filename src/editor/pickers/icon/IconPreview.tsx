/* eslint-disable @next/next/no-img-element -- previews are data URLs built from bundled SVG, which next/image cannot optimize */
import { PREVIEW_GLYPH_COLORS } from "./constants";
import {
  iconPreviewUrl,
  type LoadedIconSet,
} from "@/editor/icon-catalogs/registry";
import type { IconVariant, PreviewTheme } from "@/editor/icon-catalogs/types";
import { cn } from "@/lib/utils";

interface IconPreviewProps {
  readonly set: LoadedIconSet;
  readonly name: string;
  readonly variant: IconVariant;
  readonly theme: PreviewTheme;
  readonly className: string;
}

export function IconPreview({
  set,
  name,
  variant,
  theme,
  className,
}: IconPreviewProps) {
  const src = iconPreviewUrl(set, name, variant, PREVIEW_GLYPH_COLORS[theme]);

  if (src === null) {
    return (
      <span aria-hidden className={cn("rounded-sm bg-field", className)} />
    );
  }

  return (
    <img
      src={src}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn("object-contain", className)}
    />
  );
}
