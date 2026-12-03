import { SunMoon } from "lucide-react";
import type { KeyboardEvent, MouseEvent } from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { BACKDROP_VARIANTS } from "./constants";
import {
  iconTitle,
  iconVariants,
  themeVariant,
  type LoadedIconSet,
} from "@/editor/icon-catalogs/registry";
import type {
  IconCatalogGroup,
  IconVariant,
  PreviewTheme,
} from "@/editor/icon-catalogs/types";
import type { PickerItem } from "@/editor/hooks/list/virtual-grid";
import { IconPreview } from "./IconPreview";
import { useTranslations } from "next-intl";

export type IconInsertHandler = (
  set: LoadedIconSet,
  name: string,
  variant: IconVariant,
  shouldClose: boolean,
) => void;

interface IconCellProps {
  readonly item: PickerItem;
  readonly index: number;
  readonly set: LoadedIconSet;
  readonly catalogName: string;
  readonly group: IconCatalogGroup;
  readonly theme: PreviewTheme;
  readonly isTabStop: boolean;
  readonly isSelected: boolean;
  readonly onInsert: IconInsertHandler;
  readonly onClose: () => void;
  readonly onFocusIndex: (index: number) => void;
  readonly onHover: (item: PickerItem | null) => void;
  readonly onGridKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => void;
}

export function IconCell({
  item,
  index,
  set,
  catalogName,
  group,
  theme,
  isTabStop,
  isSelected,
  onInsert,
  onClose,
  onFocusIndex,
  onHover,
  onGridKeyDown,
}: IconCellProps) {
  const t = useTranslations("editor.icons");
  const variant = item.variant ?? themeVariant(set, item.name, theme);
  const variants = iconVariants(set, item.name);
  const title = iconTitle(set, item.name);
  const isLogo = group === "logos";

  if (variant === null) {
    return <div role="gridcell" className={isLogo ? "h-18 w-20" : "size-9"} />;
  }

  const needsBackdrop = BACKDROP_VARIANTS[theme].includes(variant);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail > 1) {
      onClose();
      return;
    }
    onInsert(set, item.name, variant, false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" && event.shiftKey) {
      event.preventDefault();
      onInsert(set, item.name, variant, true);
      return;
    }
    onGridKeyDown(event, index);
  };

  return (
    <div role="gridcell" aria-selected={isSelected}>
      <ContextMenu>
        <Tooltip>
          <ContextMenuTrigger asChild disabled={variants.length < 2}>
            <TooltipTrigger asChild>
              <button
                type="button"
                data-item-index={index}
                tabIndex={isTabStop ? 0 : -1}
                aria-label={t("cellLabel", { title, catalog: catalogName })}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
                onFocus={() => onFocusIndex(index)}
                onMouseEnter={() => onHover(item)}
                onMouseLeave={() => onHover(null)}
                className={cn(
                  "relative flex items-center justify-center rounded-md text-text outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none",
                  isLogo ? "h-18 w-20 flex-col gap-1 px-1" : "size-9",
                  needsBackdrop && "bg-field",
                  isSelected && "bg-selected ring-1 ring-brand",
                )}
              >
                <IconPreview
                  set={set}
                  name={item.name}
                  variant={variant}
                  theme={theme}
                  className={isLogo ? "h-8 max-w-full" : "size-5"}
                />
                {isLogo ? (
                  <span className="w-full truncate text-center text-2xs text-subtle">
                    {title}
                  </span>
                ) : null}
                {variants.length > 1 ? (
                  <SunMoon
                    aria-hidden
                    className="absolute top-1 right-1 size-2.5 text-faint"
                  />
                ) : null}
              </button>
            </TooltipTrigger>
          </ContextMenuTrigger>
          <TooltipContent>
            {t("cellTooltip", { title, catalog: catalogName })}
          </TooltipContent>
        </Tooltip>
        <ContextMenuContent className="w-48">
          {variants.map((option) => (
            <ContextMenuItem
              key={option}
              className="text-xs"
              onSelect={() => onInsert(set, item.name, option, false)}
            >
              {t(`variants.${option}`)}
            </ContextMenuItem>
          ))}
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
}
