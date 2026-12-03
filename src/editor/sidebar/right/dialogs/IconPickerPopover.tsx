/* eslint-disable @next/next/no-img-element -- the preview is the node's own data URL, which next/image cannot optimize */
import { Replace } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MIXED } from "../../../bridge/selectors";
import { useSelectedImageField } from "../../../bridge/useSelectedProps";
import type { IconPickHandler } from "@/editor/pickers/icon/useInsertIcon";
import { parseIconName } from "../../../icon-catalogs/icon-name";
import { findCatalog } from "../../../icon-catalogs/catalog-lookup";
import { SVG } from "../../../utils/svg";
import { useTranslations } from "next-intl";

const IconBrowser = dynamic(
  () =>
    import("@/editor/pickers/icon/IconBrowser").then(
      (module) => module.IconBrowser,
    ),
  { ssr: false },
);

interface IconPickerPopoverProps {
  readonly onPick: IconPickHandler;
}

type ParsedIcon = ReturnType<typeof parseIconName>;
type IconCatalog = ReturnType<typeof findCatalog>;

interface IconSelection {
  readonly iconSrc: string | null;
  readonly icon: ParsedIcon | null;
  readonly catalog: IconCatalog | null;
}

function isFilledInput(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.value !== "";
}

function useIconSelection(): IconSelection {
  const src = useSelectedImageField("src");
  const storedName = useSelectedImageField("name");

  const iconSrc = src !== MIXED && SVG.IsEncode(src) ? src : null;
  const icon =
    iconSrc === null || storedName === MIXED ? null : parseIconName(storedName);
  const catalog =
    icon === null || icon.catalogId === null
      ? null
      : findCatalog(icon.catalogId);
  return { iconSrc, icon, catalog };
}

function useIconTriggerLabel(selection: IconSelection): string {
  const t = useTranslations("editor.icons");
  const { icon, catalog } = selection;
  if (icon === null) return t("choose");
  return t(catalog === null ? "change" : "changeFrom", {
    name: icon.name,
    catalog: catalog === null ? "" : catalog.name,
  });
}

export function IconPickerPopover({ onPick }: IconPickerPopoverProps) {
  const t = useTranslations("editor.icons");
  const [isOpen, setIsOpen] = useState(false);
  const selection = useIconSelection();
  const label = useIconTriggerLabel(selection);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="flex h-8 w-full min-w-0 items-center gap-2 rounded-md bg-field px-2 text-left text-xs outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none"
        >
          <IconTriggerContent selection={selection} />
          <Replace aria-hidden className="size-3.5 shrink-0 text-subtle" />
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
        className="h-[520px] max-h-[calc(100vh-32px)] w-[360px] overflow-hidden p-0"
      >
        <IconBrowser
          selectedIcon={selection.icon}
          onPick={onPick}
          onClose={() => setIsOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}

function IconTriggerContent({
  selection,
}: {
  readonly selection: IconSelection;
}) {
  const t = useTranslations("editor.icons");
  const { iconSrc, icon, catalog } = selection;

  return (
    <>
      {iconSrc === null ? null : (
        <img
          src={iconSrc}
          alt=""
          aria-hidden
          className="size-4 shrink-0 object-contain"
        />
      )}
      {icon === null ? (
        <span className="min-w-0 flex-1 truncate text-subtle">
          {t("choose")}
        </span>
      ) : (
        <span title={icon.name} className="min-w-0 flex-1 truncate">
          {icon.name}
        </span>
      )}
      {catalog === null ? null : (
        <span className="shrink-0 text-2xs text-faint">{catalog.name}</span>
      )}
    </>
  );
}
