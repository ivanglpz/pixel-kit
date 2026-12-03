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

interface IconCellMenuProps extends IconCellProps {
  readonly variant: IconVariant;
}

function cellSize(group: IconCatalogGroup): string {
  return group === "logos" ? "h-18 w-20" : "size-9";
}

function cellClass({
  group,
  theme,
  variant,
  isSelected,
}: IconCellMenuProps): string {
  return cn(
    "relative flex items-center justify-center rounded-md text-text outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none",
    group === "logos" ? "h-18 w-20 flex-col gap-1 px-1" : "size-9",
    BACKDROP_VARIANTS[theme].includes(variant) && "bg-field",
    isSelected && "bg-selected ring-1 ring-brand",
  );
}

function cellLabel({ set, item, catalogName }: IconCellMenuProps) {
  return { title: iconTitle(set, item.name), catalog: catalogName };
}

function createCellHandlers({
  item,
  index,
  set,
  variant,
  onInsert,
  onClose,
  onGridKeyDown,
}: IconCellMenuProps) {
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

  return { handleClick, handleKeyDown };
}

function IconCellFace(props: IconCellMenuProps) {
  const { set, item, variant, theme, group } = props;
  const { title } = cellLabel(props);
  const isLogo = group === "logos";

  return (
    <>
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
      {iconVariants(set, item.name).length > 1 ? (
        <SunMoon
          aria-hidden
          className="absolute top-1 right-1 size-2.5 text-faint"
        />
      ) : null}
    </>
  );
}

function VariantItems({ set, item, onInsert }: IconCellMenuProps) {
  const t = useTranslations("editor.icons");

  return (
    <ContextMenuContent className="w-48">
      {iconVariants(set, item.name).map((option) => (
        <ContextMenuItem
          key={option}
          className="text-xs"
          onSelect={() => onInsert(set, item.name, option, false)}
        >
          {t(`variants.${option}`)}
        </ContextMenuItem>
      ))}
    </ContextMenuContent>
  );
}

function IconCellMenu(props: IconCellMenuProps) {
  const t = useTranslations("editor.icons");
  const variantCount = iconVariants(props.set, props.item.name).length;
  const label = cellLabel(props);
  const { handleClick, handleKeyDown } = createCellHandlers(props);

  return (
    <ContextMenu>
      <Tooltip>
        <ContextMenuTrigger asChild disabled={variantCount < 2}>
          <TooltipTrigger asChild>
            <button
              type="button"
              data-item-index={props.index}
              tabIndex={props.isTabStop ? 0 : -1}
              aria-label={t("cellLabel", label)}
              onClick={handleClick}
              onKeyDown={handleKeyDown}
              onFocus={() => props.onFocusIndex(props.index)}
              onMouseEnter={() => props.onHover(props.item)}
              onMouseLeave={() => props.onHover(null)}
              className={cellClass(props)}
            >
              <IconCellFace {...props} />
            </button>
          </TooltipTrigger>
        </ContextMenuTrigger>
        <TooltipContent>{t("cellTooltip", label)}</TooltipContent>
      </Tooltip>
      <VariantItems {...props} />
    </ContextMenu>
  );
}

export function IconCell(props: IconCellProps) {
  const { item, set, theme, group, isSelected } = props;
  const variant = item.variant ?? themeVariant(set, item.name, theme);

  if (variant === null) {
    return <div role="gridcell" className={cellSize(group)} />;
  }

  return (
    <div role="gridcell" aria-selected={isSelected}>
      <IconCellMenu {...props} variant={variant} />
    </div>
  );
}
