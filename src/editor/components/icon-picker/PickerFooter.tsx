import type { IconSetState } from "../../hooks/useIconSets";
import { findCatalog } from "../../icon-catalogs/catalog-lookup";
import { iconTitle, themeVariant } from "../../icon-catalogs/registry";
import type { IconLicense, PreviewTheme } from "../../icon-catalogs/types";
import type { PickerItem } from "../../utils/virtual-grid";
import { IconPreview } from "./IconPreview";

interface PickerFooterProps {
  activeItem: PickerItem | null;
  sets: ReadonlyMap<string, IconSetState>;
  theme: PreviewTheme;
  summary: string;
}

function licenseLabel(license: IconLicense): string {
  return license.isTrademark ? `${license.spdx} · Trademark` : license.spdx;
}

function ActiveItem({
  item,
  state,
  theme,
}: {
  item: PickerItem;
  state: IconSetState | null;
  theme: PreviewTheme;
}) {
  const catalog = findCatalog(item.catalogId);
  const set = state !== null && state.kind === "ready" ? state.set : null;
  const variant =
    set === null ? null : (item.variant ?? themeVariant(set, item.name, theme));

  return (
    <>
      {set !== null && variant !== null ? (
        <IconPreview
          set={set}
          name={item.name}
          variant={variant}
          theme={theme}
          className="size-4 shrink-0"
        />
      ) : null}
      <span className="min-w-0 truncate text-text">
        {set === null ? item.name : iconTitle(set, item.name)}
      </span>
      {catalog === null ? null : (
        <span className="shrink-0">{`${catalog.name} · ${licenseLabel(catalog.license)}`}</span>
      )}
    </>
  );
}

export function PickerFooter({
  activeItem,
  sets,
  theme,
  summary,
}: PickerFooterProps) {
  return (
    <footer className="flex h-8 shrink-0 items-center gap-2 border-t border-edge px-3 text-2xs text-subtle">
      {activeItem === null ? (
        <span className="truncate">{summary}</span>
      ) : (
        <ActiveItem
          item={activeItem}
          state={sets.get(activeItem.catalogId) ?? null}
          theme={theme}
        />
      )}
    </footer>
  );
}
