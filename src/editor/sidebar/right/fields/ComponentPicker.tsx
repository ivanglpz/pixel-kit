import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ChevronDown, Component, Diamond } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useComponentLibrary } from "../../../bridge/useComponentLibrary";
import { AssetSearch } from "../../left/assets/AssetSearch";

interface ComponentPickerProps {
  readonly label: string;
  readonly currentName: string;
  readonly onPick: (componentId: string) => void;
}

export function ComponentPicker({
  label,
  currentName,
  onPick,
}: ComponentPickerProps) {
  const t = useTranslations("editor.components");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const library = useComponentLibrary(query);

  const handlePick = (componentId: string) => {
    setOpen(false);
    setQuery("");
    onPick(componentId);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={currentName}
          className="flex h-7 w-full min-w-0 items-center gap-1.5 rounded-md bg-field pr-2 pl-2 text-xs text-text outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none"
        >
          <Diamond aria-hidden="true" className="size-3 shrink-0 text-brand" />
          <span className="min-w-0 flex-1 truncate text-left">
            {currentName}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="size-3 shrink-0 text-subtle"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-64 flex-col gap-2 p-2">
        <AssetSearch
          label={t("instance.searchComponents")}
          query={query}
          isDisabled={false}
          onQueryChange={setQuery}
        />
        {library.groups.length === 0 ? (
          <p
            role="status"
            className="px-1 py-4 text-center text-xs text-subtle"
          >
            {library.total === 0
              ? t("library.emptyTitle")
              : t("library.noMatch", { query: query.trim() })}
          </p>
        ) : (
          <div className="max-h-64 overflow-y-auto">
            {library.groups.map((group) => (
              <section key={group.name} aria-label={group.name}>
                <h4 className="px-1 py-1 text-2xs font-medium text-subtle">
                  {group.name}
                </h4>
                <ul className="m-0 flex list-none flex-col gap-px p-0">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        title={item.name}
                        onClick={() => handlePick(item.insertId)}
                        className="flex h-8 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left text-xs text-text outline-none hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60"
                      >
                        <Component
                          aria-hidden="true"
                          size={14}
                          className="shrink-0 text-brand"
                        />
                        <span className="min-w-0 flex-1 truncate">
                          {item.name}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
