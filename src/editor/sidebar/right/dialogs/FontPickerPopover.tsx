import { ChevronDown } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MIXED } from "../../../bridge/selectors";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useSetFontFamily } from "../../../bridge/useSetFontFamily";
import {
  fontFamilyStack,
  isCatalogFontFamily,
  previewFontFace,
} from "../../../constants/fonts";
import { useDocumentFont } from "../../../hooks/useDocumentFont";
import { useTranslations } from "next-intl";

const FontBrowser = dynamic(
  () =>
    import("../../../components/font-picker/FontBrowser").then(
      (module) => module.FontBrowser,
    ),
  { ssr: false },
);

function isFilledInput(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.value !== "";
}

interface FontFamilyPickerProps {
  readonly family: string | null;
  readonly onPick: (family: string) => void;
}

export function FontPickerPopover() {
  const fontFamily = useSelectedValue("fontFamily");
  const setFontFamily = useSetFontFamily();

  return (
    <FontFamilyPicker
      family={fontFamily === MIXED ? null : fontFamily}
      onPick={setFontFamily}
    />
  );
}

export function FontFamilyPicker({ family, onPick }: FontFamilyPickerProps) {
  const t = useTranslations("editor.fonts");
  const [isOpen, setIsOpen] = useState(false);
  const previewStatus = useDocumentFont(
    family === null ? null : previewFontFace(family),
  );

  const isKnown = family !== null && isCatalogFontFamily(family);
  const isPreviewReady = previewStatus === "ready";

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={
            family === null ? t("familyMixed") : t("family", { family })
          }
          className="flex h-7 w-full min-w-0 items-center gap-2 rounded-md bg-field px-2 text-left text-xs outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none"
        >
          {family === null ? (
            <span className="min-w-0 flex-1 truncate text-subtle">
              {t("mixed")}
            </span>
          ) : (
            <span
              title={family}
              className="min-w-0 flex-1 truncate text-text"
              style={
                isPreviewReady
                  ? { fontFamily: fontFamilyStack(family) }
                  : undefined
              }
            >
              {family}
            </span>
          )}
          {family === null || isKnown ? null : (
            <span
              title={t("notInCatalogHint")}
              className="shrink-0 text-2xs text-faint"
            >
              {t("notInCatalog")}
            </span>
          )}
          <ChevronDown aria-hidden className="size-3 shrink-0 text-subtle" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        aria-label={t("choose")}
        side="left"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          if (isFilledInput(event.target)) event.preventDefault();
        }}
        className="h-[520px] max-h-[calc(100vh-32px)] w-[320px] overflow-hidden p-0"
      >
        <FontBrowser
          selectedFamily={family}
          onPick={onPick}
          onClose={() => setIsOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
