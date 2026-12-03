import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ChevronDown, Component, Diamond } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ComponentProps } from "react";
import {
  useComponentLibrary,
  type LibraryGroup,
} from "../../../bridge/useComponentLibrary";
import { AssetSearch } from "../../left/assets/AssetSearch";

type ComponentLibrary = ReturnType<typeof useComponentLibrary>;

interface ComponentPickerResultsProps {
  readonly library: ComponentLibrary;
  readonly query: string;
  readonly onPick: (componentId: string) => void;
}

interface ComponentPickerProps {
  readonly label: string;
  readonly currentName: string;
  readonly onPick: (componentId: string) => void;
}

export function ComponentPicker(props: ComponentPickerProps) {
  const t = useTranslations("editor.components");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const library = useComponentLibrary(query);
  const { label, currentName, onPick } = props;

  const handlePick = (componentId: string) => {
    setOpen(false);
    setQuery("");
    onPick(componentId);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <ComponentPickerTrigger label={label} currentName={currentName} />
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-64 flex-col gap-2 p-2">
        <AssetSearch
          label={t("instance.searchComponents")}
          query={query}
          isDisabled={false}
          onQueryChange={setQuery}
        />
        <ComponentPickerResults
          library={library}
          query={query}
          onPick={handlePick}
        />
      </PopoverContent>
    </Popover>
  );
}

function ComponentPickerTrigger({
  label,
  currentName,
  ...rest
}: ComponentProps<"button"> & {
  readonly label: string;
  readonly currentName: string;
}) {
  return (
    <button
      {...rest}
      type="button"
      aria-label={label}
      title={currentName}
      className="flex h-7 w-full min-w-0 items-center gap-1.5 rounded-md bg-field pr-2 pl-2 text-xs text-text outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none"
    >
      <Diamond aria-hidden="true" className="size-3 shrink-0 text-brand" />
      <span className="min-w-0 flex-1 truncate text-left">{currentName}</span>
      <ChevronDown aria-hidden="true" className="size-3 shrink-0 text-subtle" />
    </button>
  );
}

function ComponentPickerResults(props: ComponentPickerResultsProps) {
  const t = useTranslations("editor.components");
  const { library, query, onPick } = props;

  if (library.groups.length === 0) {
    return (
      <p role="status" className="px-1 py-4 text-center text-xs text-subtle">
        {library.total === 0
          ? t("library.emptyTitle")
          : t("library.noMatch", { query: query.trim() })}
      </p>
    );
  }
  return (
    <div className="max-h-64 overflow-y-auto">
      {library.groups.map((group) => (
        <ComponentPickerGroup key={group.name} group={group} onPick={onPick} />
      ))}
    </div>
  );
}

function ComponentPickerGroup({
  group,
  onPick,
}: {
  readonly group: LibraryGroup;
  readonly onPick: (componentId: string) => void;
}) {
  return (
    <section aria-label={group.name}>
      <h4 className="px-1 py-1 text-2xs font-medium text-subtle">
        {group.name}
      </h4>
      <ul className="m-0 flex list-none flex-col gap-px p-0">
        {group.items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              title={item.name}
              onClick={() => onPick(item.insertId)}
              className="flex h-8 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left text-xs text-text outline-none hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60"
            >
              <Component
                aria-hidden="true"
                size={14}
                className="shrink-0 text-brand"
              />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
