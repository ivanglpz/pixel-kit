import type { IconSetState } from "./useIconSets";
import { findCatalog } from "@/editor/icon-catalogs/catalog-lookup";
import { iconTitle, themeVariant } from "@/editor/icon-catalogs/registry";
import type { PreviewTheme } from "@/editor/icon-catalogs/types";
import type { PickerItem } from "@/editor/hooks/list/virtual-grid";
import { IconPreview } from "./IconPreview";
import { useTranslations } from "next-intl";

interface PickerFooterProps {
  readonly activeItem: PickerItem | null;
  readonly sets: ReadonlyMap<string, IconSetState>;
  readonly theme: PreviewTheme;
  readonly summary: string;
}

function CatalogLicense({ catalogId }: { readonly catalogId: string }) {
  const t = useTranslations("editor.icons");
  const catalog = findCatalog(catalogId);
  if (catalog === null) return null;

  return (
    <span className="shrink-0">
      {t("catalogLicense", {
        catalog: catalog.name,
        license: catalog.license.isTrademark
          ? t("trademark", { spdx: catalog.license.spdx })
          : catalog.license.spdx,
      })}
    </span>
  );
}

function ActiveItem({
  item,
  state,
  theme,
}: {
  readonly item: PickerItem;
  readonly state: IconSetState | null;
  readonly theme: PreviewTheme;
}) {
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
      <CatalogLicense catalogId={item.catalogId} />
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
