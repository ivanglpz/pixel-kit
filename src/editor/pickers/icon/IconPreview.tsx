import { PREVIEW_GLYPH_COLORS } from "./constants";
import {
  iconPreviewUrl,
  type LoadedIconSet,
} from "@/editor/icon-catalogs/registry";
import type { IconVariant, PreviewTheme } from "@/editor/icon-catalogs/types";
import { cn } from "@/lib/utils";
import { RemoteImage } from "@/components/RemoteImage";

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
    <RemoteImage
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
