import { Check } from "lucide-react";
import type { CSSProperties, KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import {
  FONT_PREVIEW_SCALES,
  fontFamilyStack,
  previewFontFace,
} from "@/editor/constants/fonts";
import type { FontCatalogEntry } from "@/editor/core/fonts/types";
import { useDocumentFont } from "./useDocumentFont";
import { useTranslations } from "next-intl";

export type FontApplyHandler = (family: string, shouldClose: boolean) => void;

interface FontRowProps {
  readonly family: string;
  readonly entry: FontCatalogEntry | null;
  readonly index: number;
  readonly isTabStop: boolean;
  readonly isSelected: boolean;
  readonly onApply: FontApplyHandler;
  readonly onFocusIndex: (index: number) => void;
  readonly onListKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => void;
}

const PREVIEW_FONT_SIZE_REM = 0.875;

function previewStyle(
  family: string,
  entry: FontCatalogEntry,
  weight: number,
): CSSProperties {
  return {
    fontFamily: fontFamilyStack(family),
    fontWeight: weight,
    fontSize: `${PREVIEW_FONT_SIZE_REM * FONT_PREVIEW_SCALES[entry.category]}rem`,
  };
}

const ROW_CLASS =
  "flex h-8 w-full items-center gap-2 rounded-md px-1.5 text-left outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none";

interface FontRowLabelProps {
  readonly family: string;
  readonly entry: FontCatalogEntry | null;
}

function FontRowLabel({ family, entry }: FontRowLabelProps) {
  const status = useDocumentFont(
    entry === null ? null : previewFontFace(family),
  );

  const face = entry === null ? null : previewFontFace(family);
  const isPreviewReady = status === "ready" && entry !== null && face !== null;

  return (
    <span
      title={family}
      className={cn(
        "min-w-0 flex-1 truncate text-sm transition-colors duration-100 motion-reduce:transition-none",
        isPreviewReady ? "text-text" : "text-subtle",
      )}
      style={
        isPreviewReady ? previewStyle(family, entry, face.weight) : undefined
      }
    >
      {family}
    </span>
  );
}

interface FontRowMetaProps {
  readonly isSelected: boolean;
  readonly entry: FontCatalogEntry | null;
}

function FontRowMeta({ isSelected, entry }: FontRowMetaProps) {
  const t = useTranslations("editor.fonts");

  if (isSelected) {
    return <Check aria-hidden className="size-3.5 shrink-0 text-brand" />;
  }

  return (
    <span className="shrink-0 text-2xs text-faint">
      {entry === null
        ? t("notInCatalog")
        : t("weights", { count: entry.weights.length })}
    </span>
  );
}

export function FontRow({
  family,
  entry,
  index,
  isTabStop,
  isSelected,
  onApply,
  onFocusIndex,
  onListKeyDown,
}: FontRowProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onApply(family, !event.shiftKey);
      return;
    }
    onListKeyDown(event, index);
  };

  return (
    <button
      type="button"
      role="option"
      aria-selected={isSelected}
      data-row-index={index}
      tabIndex={isTabStop ? 0 : -1}
      onClick={() => onApply(family, true)}
      onKeyDown={handleKeyDown}
      onFocus={() => onFocusIndex(index)}
      className={cn(ROW_CLASS, isSelected && "bg-selected")}
    >
      <FontRowLabel family={family} entry={entry} />
      <FontRowMeta isSelected={isSelected} entry={entry} />
    </button>
  );
}
