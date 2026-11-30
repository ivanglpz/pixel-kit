import {
  FONT_CATALOG,
  FONT_PREVIEW_SCALES,
  fontFamilyStack,
  previewFontFace,
  useDocumentFont,
  type FontCatalogEntry,
} from "@/editor/ui";
import type { CSSProperties } from "react";

interface CatalogFontStyle {
  readonly ready: boolean;
  readonly style: CSSProperties;
}

const NOT_READY: CatalogFontStyle = { ready: false, style: {} };

export function useCatalogFontStyle(
  family: string,
  baseSizeRem: number,
): CatalogFontStyle {
  const status = useDocumentFont(previewFontFace(family));

  const face = previewFontFace(family);
  const entry =
    FONT_CATALOG.find((item: FontCatalogEntry) => item.family === family) ??
    null;

  if (status !== "ready" || face === null || entry === null) return NOT_READY;

  return {
    ready: true,
    style: {
      fontFamily: fontFamilyStack(family),
      fontWeight: face.weight,
      fontSize: `${baseSizeRem * FONT_PREVIEW_SCALES[entry.category]}rem`,
    },
  };
}
