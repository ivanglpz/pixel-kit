import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { selectCurrentPage, selectPages } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useDispatch } from "../bridge/useDispatch";
import { useTranslations } from "next-intl";

export function PublicPageSwitcher() {
  const t = useTranslations("editor.public");
  const dispatch = useDispatch();

  const pages = useCoreSelector("doc", selectPages);
  const currentPage = useCoreSelector("doc", selectCurrentPage);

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
        <DropdownMenuRadioGroup
          value={currentPage.id}
          onValueChange={(pageId) => dispatch({ kind: "setPage", pageId })}
        >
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
