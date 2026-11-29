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
  ASSET_SORT_LABELS,
  ASSET_SORT_OPTIONS,
  ASSET_TYPE_LABELS,
  ASSET_USAGE_LABELS,
  clearAssetFilters,
  hasActiveAssetFilters,
  isAssetSort,
  type AssetListFilters,
} from "@/utils/assetList";
import {
  ASSET_FILE_TYPES,
  ASSET_USAGE_FILTERS,
  type AssetFacets,
} from "@/utils/assets";
import { ChevronDown, LayoutGrid, List, Search, X } from "lucide-react";
import type { ChangeEvent, RefObject } from "react";
import {
  ALL_FILTER_VALUE,
  AssetFilterMenu,
  type AssetFilterOption,
} from "./AssetFilterMenu";
import { AssetUploaderAvatar } from "./AssetUploaderAvatar";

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

function buildProjectOptions(
  facets: AssetFacets | null,
): readonly AssetFilterOption[] {
  const projects = facets === null ? [] : facets.projects;
  return [
    { value: ALL_FILTER_VALUE, label: "All projects", count: null, icon: null },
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
): readonly AssetFilterOption[] {
  const types = facets === null ? [] : facets.types;
  return [
    { value: ALL_FILTER_VALUE, label: "All types", count: null, icon: null },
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
            label: "You",
            count: self === undefined ? null : self.count,
            icon: null,
          },
        ];
  return [
    { value: ALL_FILTER_VALUE, label: "Anyone", count: null, icon: null },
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
): readonly AssetFilterOption[] {
  return ASSET_USAGE_FILTERS.map((usage) => ({
    value: usage,
    label: ASSET_USAGE_LABELS[usage],
    count: facets === null || usage === "all" ? null : facets.usage[usage],
    icon: null,
  }));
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
  const hasFilters = hasActiveAssetFilters(filters);

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) =>
    onQueryChange(event.target.value);

  const handleClearQuery = () => {
    searchRef.current?.focus();
    return onQueryChange("");
  };

  const handleProjectChange = (value: string) =>
    onFiltersChange({ ...filters, projectId: fromFilterValue(value) });

  const handleTypeChange = (value: string) => {
    const fileType = ASSET_FILE_TYPES.find((candidate) => candidate === value);
    return onFiltersChange({
      ...filters,
      type: fileType === undefined ? null : fileType,
    });
  };

  const handleUploaderChange = (value: string) =>
    onFiltersChange({ ...filters, uploadedBy: fromFilterValue(value) });

  const handleUsageChange = (value: string) => {
    const usage = ASSET_USAGE_FILTERS.find((candidate) => candidate === value);
    return onFiltersChange({
      ...filters,
      usage: usage === undefined ? "all" : usage,
    });
  };

  const handleSortChange = (value: string) => {
    if (!isAssetSort(value)) return null;
    return onFiltersChange({ ...filters, sort: value });
  };

  const handleClearFilters = () => onFiltersChange(clearAssetFilters(filters));
  const handleGridView = () => onFiltersChange({ ...filters, view: "grid" });
  const handleListView = () => onFiltersChange({ ...filters, view: "list" });

  return (
    <div className="flex min-h-8 flex-wrap items-center gap-2">
      <div className="relative w-full max-w-xs min-[520px]:w-56">
        <Search
          aria-hidden="true"
          className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-faint"
        />
        <Input
          ref={searchRef}
          type="text"
          aria-label="Search assets"
          aria-keyshortcuts="/"
          placeholder="Search by name"
          value={filters.q}
          onChange={handleQueryChange}
          className="h-8 pr-8 pl-8 text-xs md:text-xs"
        />
        {filters.q !== "" && (
          <IconButton
            aria-label="Clear search"
            size="icon-xs"
            className="absolute top-1/2 right-1 -translate-y-1/2"
            onClick={handleClearQuery}
          >
            <X aria-hidden="true" />
          </IconButton>
        )}
      </div>
      <AssetFilterMenu
        label="Project"
        value={toFilterValue(filters.projectId)}
        options={buildProjectOptions(facets)}
        isDisabled={isDisabled}
        onChange={handleProjectChange}
      />
      <AssetFilterMenu
        label="Type"
        value={toFilterValue(filters.type)}
        options={buildTypeOptions(facets)}
        isDisabled={isDisabled}
        onChange={handleTypeChange}
      />
      <AssetFilterMenu
        label="Uploaded by"
        value={toFilterValue(filters.uploadedBy)}
        options={buildUploaderOptions(facets, currentUserId)}
        isDisabled={isDisabled}
        onChange={handleUploaderChange}
      />
      <AssetFilterMenu
        label="Usage"
        value={filters.usage}
        options={buildUsageOptions(facets)}
        isDisabled={isDisabled}
        onChange={handleUsageChange}
      />
      {hasFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs"
          onClick={handleClearFilters}
        >
          Clear filters
        </Button>
      )}
      <div className="ml-auto flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDisabled}
              className="gap-1 text-xs"
            >
              <span className="text-subtle">Sort:</span>
              {ASSET_SORT_LABELS[filters.sort]}
              <ChevronDown aria-hidden="true" className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuRadioGroup
              value={filters.sort}
              onValueChange={handleSortChange}
            >
              {ASSET_SORT_OPTIONS.map((option) => (
                <DropdownMenuRadioItem
                  key={option.value}
                  value={option.value}
                  className="text-xs"
                >
                  {option.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="flex items-center gap-1">
          <IconButton
            aria-label="Grid view"
            pressed={filters.view === "grid"}
            onClick={handleGridView}
          >
            <LayoutGrid aria-hidden="true" />
          </IconButton>
          <IconButton
            aria-label="List view"
            pressed={filters.view === "list"}
            onClick={handleListView}
          >
            <List aria-hidden="true" />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
