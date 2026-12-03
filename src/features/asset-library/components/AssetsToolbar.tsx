import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import {
  ASSET_TYPE_LABELS,
  clearAssetFilters,
  hasActiveAssetFilters,
  isAssetSort,
} from "@/features/assets";
import type { AssetListFilters } from "@/features/assets";
import {
  ASSET_FILE_TYPES,
  ASSET_SORTS,
  ASSET_USAGE_FILTERS,
  type AssetFacets,
  type AssetUsageFilter,
} from "@/domain/assets";
import { ChevronDown, LayoutGrid, List, Search, X } from "lucide-react";
import type { ChangeEvent, RefObject } from "react";
import {
  ALL_FILTER_VALUE,
  AssetFilterMenu,
  type AssetFilterOption,
} from "./AssetFilterMenu";
import { AssetUploaderAvatar } from "./AssetUploaderAvatar";
import { useTranslations } from "next-intl";

interface AssetsToolbarProps {
  readonly filters: AssetListFilters;
  readonly facets: AssetFacets | null;
  readonly currentUserId: string | null;
  readonly isDisabled: boolean;
  readonly searchRef: RefObject<HTMLInputElement | null>;
  readonly onQueryChange: (query: string) => unknown;
  readonly onFiltersChange: (filters: AssetListFilters) => unknown;
}

function toFilterValue(value: string | null): string {
  return value === null ? ALL_FILTER_VALUE : value;
}

function fromFilterValue(value: string): string | null {
  return value === ALL_FILTER_VALUE ? null : value;
}

interface UploaderLabels {
  readonly anyone: string;
  readonly you: string;
}

function buildProjectOptions(
  facets: AssetFacets | null,
  allLabel: string,
): readonly AssetFilterOption[] {
  const projects = facets === null ? [] : facets.projects;
  return [
    { value: ALL_FILTER_VALUE, label: allLabel, count: null, icon: null },
    ...projects.map((project) => ({
      value: project._id,
      label: project.name,
      count: project.count,
      icon: null,
    })),
  ];
}

function buildTypeOptions(
  facets: AssetFacets | null,
  allLabel: string,
): readonly AssetFilterOption[] {
  const types = facets === null ? [] : facets.types;
  return [
    { value: ALL_FILTER_VALUE, label: allLabel, count: null, icon: null },
    ...ASSET_FILE_TYPES.map((fileType) => {
      const facet = types.find((type) => type.fileType === fileType);
      return {
        value: fileType,
        label: ASSET_TYPE_LABELS[fileType],
        count: facet === undefined ? null : facet.count,
        icon: null,
      };
    }),
  ];
}

function buildUploaderOptions(
  facets: AssetFacets | null,
  currentUserId: string | null,
  labels: UploaderLabels,
): readonly AssetFilterOption[] {
  const uploaders = facets === null ? [] : facets.uploaders;
  const self = uploaders.find((uploader) => uploader._id === currentUserId);
  const others = uploaders.filter((uploader) => uploader._id !== currentUserId);
  const youOption: readonly AssetFilterOption[] =
    currentUserId === null
      ? []
      : [
          {
            value: currentUserId,
            label: labels.you,
            count: self === undefined ? null : self.count,
            icon: null,
          },
        ];
  return [
    { value: ALL_FILTER_VALUE, label: labels.anyone, count: null, icon: null },
    ...youOption,
    ...others.map((uploader) => ({
      value: uploader._id,
      label: uploader.fullName,
      count: uploader.count,
      icon: (
        <AssetUploaderAvatar
          fullName={uploader.fullName}
          photoUrl={uploader.photoUrl}
          className="size-4"
        />
      ),
    })),
  ];
}

function buildUsageOptions(
  facets: AssetFacets | null,
  labelFor: (usage: AssetUsageFilter) => string,
): readonly AssetFilterOption[] {
  return ASSET_USAGE_FILTERS.map((usage) => ({
    value: usage,
    label: labelFor(usage),
    count: facets === null || usage === "all" ? null : facets.usage[usage],
    icon: null,
  }));
}

interface AssetSearchFieldProps {
  readonly query: string;
  readonly searchRef: RefObject<HTMLInputElement | null>;
  readonly onQueryChange: (query: string) => unknown;
}

function AssetSearchField({
  query,
  searchRef,
  onQueryChange,
}: AssetSearchFieldProps) {
  const t = useTranslations("assets.toolbar");

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) =>
    onQueryChange(event.target.value);

  const handleClearQuery = () => {
    searchRef.current?.focus();
    return onQueryChange("");
  };

  return (
    <div className="relative w-full max-w-xs min-[520px]:w-56">
      <Search
        aria-hidden="true"
        className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-faint"
      />
      <Input
        ref={searchRef}
        type="text"
        aria-label={t("search")}
        aria-keyshortcuts="/"
        placeholder={t("searchPlaceholder")}
        value={query}
        onChange={handleQueryChange}
        className="h-8 pr-8 pl-8 text-xs md:text-xs"
      />
      {query !== "" && <ClearQueryButton onClick={handleClearQuery} />}
    </div>
  );
}

function ClearQueryButton({ onClick }: { readonly onClick: () => unknown }) {
  const t = useTranslations("assets.toolbar");
  return (
    <IconButton
      aria-label={t("clearSearch")}
      size="icon-xs"
      className="absolute top-1/2 right-1 -translate-y-1/2"
      onClick={onClick}
    >
      <X aria-hidden="true" />
    </IconButton>
  );
}

interface AssetFilterMenusProps {
  readonly filters: AssetListFilters;
  readonly facets: AssetFacets | null;
  readonly currentUserId: string | null;
  readonly isDisabled: boolean;
  readonly onFiltersChange: (filters: AssetListFilters) => unknown;
}

function AssetProjectTypeMenus({
  filters,
  facets,
  isDisabled,
  onFiltersChange,
}: Omit<AssetFilterMenusProps, "currentUserId">) {
  const t = useTranslations("assets.toolbar");

  const handleProjectChange = (value: string) =>
    onFiltersChange({ ...filters, projectId: fromFilterValue(value) });

  const handleTypeChange = (value: string) => {
    const fileType = ASSET_FILE_TYPES.find((candidate) => candidate === value);
    return onFiltersChange({
      ...filters,
      type: fileType === undefined ? null : fileType,
    });
  };

  return (
    <>
      <AssetFilterMenu
        label={t("project")}
        value={toFilterValue(filters.projectId)}
        options={buildProjectOptions(facets, t("allProjects"))}
        isDisabled={isDisabled}
        onChange={handleProjectChange}
      />
      <AssetFilterMenu
        label={t("type")}
        value={toFilterValue(filters.type)}
        options={buildTypeOptions(facets, t("allTypes"))}
        isDisabled={isDisabled}
        onChange={handleTypeChange}
      />
    </>
  );
}

function AssetUploaderUsageMenus({
  filters,
  facets,
  currentUserId,
  isDisabled,
  onFiltersChange,
}: AssetFilterMenusProps) {
  const t = useTranslations("assets.toolbar");
  const uploaderLabels = { anyone: t("anyone"), you: t("you") };

  const handleUploaderChange = (value: string) =>
    onFiltersChange({ ...filters, uploadedBy: fromFilterValue(value) });

  const handleUsageChange = (value: string) => {
    const usage = ASSET_USAGE_FILTERS.find((candidate) => candidate === value);
    return onFiltersChange({
      ...filters,
      usage: usage === undefined ? "all" : usage,
    });
  };

  const usageLabel = (usage: AssetUsageFilter) => t(`usage.${usage}`);

  return (
    <>
      <AssetFilterMenu
        label={t("uploadedBy")}
        value={toFilterValue(filters.uploadedBy)}
        options={buildUploaderOptions(facets, currentUserId, uploaderLabels)}
        isDisabled={isDisabled}
        onChange={handleUploaderChange}
      />
      <AssetFilterMenu
        label={t("usageLabel")}
        value={filters.usage}
        options={buildUsageOptions(facets, usageLabel)}
        isDisabled={isDisabled}
        onChange={handleUsageChange}
      />
    </>
  );
}

function AssetFilterMenus(props: AssetFilterMenusProps) {
  return (
    <>
      <AssetProjectTypeMenus
        filters={props.filters}
        facets={props.facets}
        isDisabled={props.isDisabled}
        onFiltersChange={props.onFiltersChange}
      />
      <AssetUploaderUsageMenus {...props} />
    </>
  );
}

interface AssetSortMenuProps {
  readonly sort: AssetListFilters["sort"];
  readonly isDisabled: boolean;
  readonly onSortChange: (value: string) => unknown;
}

function AssetSortMenu({ sort, isDisabled, onSortChange }: AssetSortMenuProps) {
  const t = useTranslations("assets.toolbar");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isDisabled}
          className="gap-1 text-xs"
        >
          <span className="text-subtle">{t("sort")}</span>
          {t(`sorts.${sort}`)}
          <ChevronDown aria-hidden="true" className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuRadioGroup value={sort} onValueChange={onSortChange}>
          {ASSET_SORTS.map((option) => (
            <DropdownMenuRadioItem
              key={option}
              value={option}
              className="text-xs"
            >
              {t(`sorts.${option}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface AssetViewToggleProps {
  readonly view: AssetListFilters["view"];
  readonly onGridView: () => unknown;
  readonly onListView: () => unknown;
}

function AssetViewToggle({
  view,
  onGridView,
  onListView,
}: AssetViewToggleProps) {
  const t = useTranslations("assets.toolbar");
  return (
    <div className="flex items-center gap-1">
      <IconButton
        aria-label={t("gridView")}
        pressed={view === "grid"}
        onClick={onGridView}
      >
        <LayoutGrid aria-hidden="true" />
      </IconButton>
      <IconButton
        aria-label={t("listView")}
        pressed={view === "list"}
        onClick={onListView}
      >
        <List aria-hidden="true" />
      </IconButton>
    </div>
  );
}

function AssetToolbarEnd({
  filters,
  isDisabled,
  onFiltersChange,
}: Pick<AssetFilterMenusProps, "filters" | "isDisabled" | "onFiltersChange">) {
  const handleSortChange = (value: string) => {
    if (!isAssetSort(value)) return null;
    return onFiltersChange({ ...filters, sort: value });
  };

  const handleGridView = () => onFiltersChange({ ...filters, view: "grid" });
  const handleListView = () => onFiltersChange({ ...filters, view: "list" });

  return (
    <div className="ml-auto flex items-center gap-2">
      <AssetSortMenu
        sort={filters.sort}
        isDisabled={isDisabled}
        onSortChange={handleSortChange}
      />
      <AssetViewToggle
        view={filters.view}
        onGridView={handleGridView}
        onListView={handleListView}
      />
    </div>
  );
}

function ClearFiltersButton({
  filters,
  onFiltersChange,
}: Pick<AssetFilterMenusProps, "filters" | "onFiltersChange">) {
  const t = useTranslations("assets.toolbar");

  const handleClearFilters = () => onFiltersChange(clearAssetFilters(filters));

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="text-xs"
      onClick={handleClearFilters}
    >
      {t("clearFilters")}
    </Button>
  );
}

export function AssetsToolbar({
  filters,
  facets,
  currentUserId,
  isDisabled,
  searchRef,
  onQueryChange,
  onFiltersChange,
}: AssetsToolbarProps) {
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-2">
      <AssetSearchField
        query={filters.q}
        searchRef={searchRef}
        onQueryChange={onQueryChange}
      />
      <AssetFilterMenus
        filters={filters}
        facets={facets}
        currentUserId={currentUserId}
        isDisabled={isDisabled}
        onFiltersChange={onFiltersChange}
      />
      {hasActiveAssetFilters(filters) && (
        <ClearFiltersButton
          filters={filters}
          onFiltersChange={onFiltersChange}
        />
      )}
      <AssetToolbarEnd
        filters={filters}
        isDisabled={isDisabled}
        onFiltersChange={onFiltersChange}
      />
    </div>
  );
}
