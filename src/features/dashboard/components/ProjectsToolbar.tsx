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
import { useDashboardPrefs } from "@/features/dashboard/hooks/useDashboardPrefs";
import { useWindowKeyDown } from "@/hooks/useWindowKeyDown";
import { PROJECT_SORTS } from "@/features/dashboard/utils/project-list";
import { ChevronDown, LayoutGrid, List, Search, X } from "lucide-react";
import { useRef, type RefObject } from "react";
import { OrganizationSwitcher } from "./OrganizationSwitcher";
import { useTranslations } from "next-intl";

interface ProjectsToolbarProps {
  readonly activeOrganizationId: string | null;
  readonly query: string;
  readonly canCreate: boolean;
  readonly onQueryChange: (query: string) => void;
  readonly onCreate: () => void;
}

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

function isDialogOpen(): boolean {
  return (
    document.querySelector('[role="dialog"], [role="alertdialog"]') !== null
  );
}

type DashboardPrefs = ReturnType<typeof useDashboardPrefs>;

function hasModifierKey(event: KeyboardEvent): boolean {
  return (
    event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey
  );
}

function useToolbarShortcuts({
  searchRef,
  canCreate,
  onCreate,
}: {
  readonly searchRef: RefObject<HTMLInputElement | null>;
  readonly canCreate: boolean;
  readonly onCreate: () => void;
}) {
  const handleShortcut = (event: KeyboardEvent) => {
    if (hasModifierKey(event)) return;
    if (isTypingTarget(event.target) || isDialogOpen()) return;
    if (event.key === "/") {
      event.preventDefault();
      searchRef.current?.focus();
    }
    if (event.key.toLowerCase() === "n" && canCreate) {
      event.preventDefault();
      onCreate();
    }
  };

  useWindowKeyDown(handleShortcut);
}

function SearchInput({
  query,
  searchRef,
  onChange,
}: {
  readonly query: string;
  readonly searchRef: RefObject<HTMLInputElement | null>;
  readonly onChange: (query: string) => void;
}) {
  const t = useTranslations("dashboard.toolbar");

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    onChange(event.target.value);

  return (
    <>
      <Search
        aria-hidden="true"
        className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-faint"
      />
      <Input
        ref={searchRef}
        type="text"
        aria-label={t("search")}
        placeholder={t("search")}
        value={query}
        onChange={handleChange}
        className="h-8 pr-8 pl-8 text-xs md:text-xs"
      />
    </>
  );
}

function ProjectsSearchField({
  query,
  searchRef,
  onQueryChange,
}: {
  readonly query: string;
  readonly searchRef: RefObject<HTMLInputElement | null>;
  readonly onQueryChange: (query: string) => void;
}) {
  const t = useTranslations("dashboard.toolbar");

  const handleClearQuery = () => {
    onQueryChange("");
    searchRef.current?.focus();
  };

  return (
    <div className="relative w-full max-w-xs min-[520px]:flex-1">
      <SearchInput
        query={query}
        searchRef={searchRef}
        onChange={onQueryChange}
      />
      {query !== "" && (
        <IconButton
          aria-label={t("clearSearch")}
          size="icon-xs"
          className="absolute top-1/2 right-1 -translate-y-1/2"
          onClick={handleClearQuery}
        >
          <X aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}

function SortOptions({
  sort,
  onSortChange,
}: {
  readonly sort: DashboardPrefs["sort"];
  readonly onSortChange: (value: string) => void;
}) {
  const t = useTranslations("dashboard.toolbar");
  return (
    <DropdownMenuRadioGroup value={sort} onValueChange={onSortChange}>
      {PROJECT_SORTS.map((option) => (
        <DropdownMenuRadioItem key={option} value={option} className="text-xs">
          {t(`sorts.${option}`)}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}

function ProjectsSortMenu({
  sort,
  onSortChange,
}: {
  readonly sort: DashboardPrefs["sort"];
  readonly onSortChange: DashboardPrefs["setSort"];
}) {
  const t = useTranslations("dashboard.toolbar");

  const handleSortChange = (value: string) => {
    const option = PROJECT_SORTS.find((candidate) => candidate === value);
    if (option !== undefined) onSortChange(option);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1 text-xs"
        >
          <span className="text-subtle">{t("sort")}</span>
          {t(`sorts.${sort}`)}
          <ChevronDown aria-hidden="true" className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <SortOptions sort={sort} onSortChange={handleSortChange} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ProjectsViewToggle({
  view,
  onViewChange,
}: {
  readonly view: DashboardPrefs["view"];
  readonly onViewChange: DashboardPrefs["setView"];
}) {
  const t = useTranslations("dashboard.toolbar");
  const handleGridView = () => onViewChange("grid");
  const handleListView = () => onViewChange("list");

  return (
    <div className="flex items-center gap-1">
      <IconButton
        aria-label={t("gridView")}
        pressed={view === "grid"}
        onClick={handleGridView}
      >
        <LayoutGrid aria-hidden="true" />
      </IconButton>
      <IconButton
        aria-label={t("listView")}
        pressed={view === "list"}
        onClick={handleListView}
      >
        <List aria-hidden="true" />
      </IconButton>
    </div>
  );
}

export function ProjectsToolbar({
  activeOrganizationId,
  query,
  canCreate,
  onQueryChange,
  onCreate,
}: ProjectsToolbarProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const { sort, view, setSort, setView } = useDashboardPrefs();

  useToolbarShortcuts({ searchRef, canCreate, onCreate });

  return (
    <div className="flex flex-wrap items-center gap-3">
      <OrganizationSwitcher activeOrganizationId={activeOrganizationId} />
      <ProjectsSearchField
        query={query}
        searchRef={searchRef}
        onQueryChange={onQueryChange}
      />
      <div className="ml-auto flex items-center gap-2">
        <ProjectsSortMenu sort={sort} onSortChange={setSort} />
        <ProjectsViewToggle view={view} onViewChange={setView} />
      </div>
    </div>
  );
}
