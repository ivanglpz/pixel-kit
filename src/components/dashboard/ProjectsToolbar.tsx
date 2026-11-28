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
import { useDashboardPrefs } from "@/hooks/useDashboardPrefs";
import { useOrganizations } from "@/hooks/useOrganizations";
import { PROJECT_SORT_OPTIONS } from "@/utils/projectList";
import { ChevronDown, LayoutGrid, List, Search, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef } from "react";

interface ProjectsToolbarProps {
  readonly activeOrganizationId: string | null;
  readonly query: string;
  readonly canCreate: boolean;
  readonly onOrganizationChange: (organizationId: string) => void;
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

export function ProjectsToolbar({
  activeOrganizationId,
  query,
  canCreate,
  onOrganizationChange,
  onQueryChange,
  onCreate,
}: ProjectsToolbarProps) {
  const searchRef = useRef<HTMLInputElement>(null);

  const organizations = useOrganizations();
  const { sort, view, setSort, setView } = useDashboardPrefs();

  const organizationList = organizations.data ?? [];
  const activeOrganization =
    organizationList.find(
      (organization) => organization._id === activeOrganizationId,
    ) ?? null;
  const sortLabel =
    PROJECT_SORT_OPTIONS.find((option) => option.value === sort)?.label ?? "";

  const handleSortChange = (value: string) => {
    const option = PROJECT_SORT_OPTIONS.find(
      (candidate) => candidate.value === value,
    );
    if (option) setSort(option.value);
  };

  const handleQueryChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    onQueryChange(event.target.value);

  const handleClearQuery = () => {
    onQueryChange("");
    searchRef.current?.focus();
  };

  const handleGridView = () => setView("grid");
  const handleListView = () => setView("list");

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    ) {
      return;
    }
    if (isTypingTarget(event.target) || isDialogOpen()) return;
    if (event.key === "/") {
      event.preventDefault();
      searchRef.current?.focus();
    }
    if (event.key.toLowerCase() === "n" && canCreate) {
      event.preventDefault();
      onCreate();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleShortcut(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {organizationList.length > 1 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Switch organization"
              className="max-w-48 gap-1 text-xs"
            >
              <span className="truncate">{activeOrganization?.name ?? ""}</span>
              <ChevronDown aria-hidden="true" className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuRadioGroup
              value={activeOrganizationId ?? ""}
              onValueChange={onOrganizationChange}
            >
              {organizationList.map((organization) => (
                <DropdownMenuRadioItem
                  key={organization._id}
                  value={organization._id}
                  className="text-xs"
                >
                  {organization.name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <p className="max-w-48 truncate px-1 text-xs font-medium text-subtle">
          {activeOrganization?.name ?? ""}
        </p>
      )}
      <div className="relative w-full max-w-xs min-[520px]:flex-1">
        <Search
          aria-hidden="true"
          className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-faint"
        />
        <Input
          ref={searchRef}
          type="text"
          aria-label="Search projects"
          placeholder="Search projects"
          value={query}
          onChange={handleQueryChange}
          className="h-8 pr-8 pl-8 text-xs md:text-xs"
        />
        {query !== "" && (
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
      <div className="ml-auto flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1 text-xs"
            >
              <span className="text-subtle">Sort:</span>
              {sortLabel}
              <ChevronDown aria-hidden="true" className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuRadioGroup
              value={sort}
              onValueChange={handleSortChange}
            >
              {PROJECT_SORT_OPTIONS.map((option) => (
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
            pressed={view === "grid"}
            onClick={handleGridView}
          >
            <LayoutGrid aria-hidden="true" />
          </IconButton>
          <IconButton
            aria-label="List view"
            pressed={view === "list"}
            onClick={handleListView}
          >
            <List aria-hidden="true" />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
