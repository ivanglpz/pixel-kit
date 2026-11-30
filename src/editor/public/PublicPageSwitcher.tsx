import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PublicPageEntry } from "@/domain/public-project";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";

interface PublicPageSwitcherProps {
  readonly pages: readonly PublicPageEntry[];
  readonly currentPageId: string | null;
  readonly onSelect: (pageId: string) => void;
}

export function PublicPageSwitcher({
  pages,
  currentPageId,
  onSelect,
}: PublicPageSwitcherProps) {
  const t = useTranslations("editor.public");

  const currentPage = pages.find((page) => page.id === currentPageId) ?? null;

  if (pages.length < 2 || currentPage === null) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={t("page", { name: currentPage.name })}
          className="min-w-0 max-w-28 gap-1 sm:max-w-48 text-xs text-text hover:bg-field-hover dark:hover:bg-field-hover"
        >
          <span className="truncate">{currentPage.name}</span>
          <ChevronDown className="size-3.5 text-subtle" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56 rounded-lg">
        <DropdownMenuLabel className="text-2xs font-medium text-subtle">
          {t("pages")}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={currentPage.id} onValueChange={onSelect}>
          {pages.map((page) => (
            <DropdownMenuRadioItem
              key={page.id}
              value={page.id}
              className="text-xs"
            >
              <span className="truncate" title={page.name}>
                {page.name}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
