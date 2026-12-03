import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Search, X } from "lucide-react";
import { useRef, type ChangeEvent } from "react";
import { useTranslations } from "next-intl";

interface AssetSearchProps {
  readonly label: string;
  readonly query: string;
  readonly isDisabled: boolean;
  readonly onQueryChange: (query: string) => void;
}

export function AssetSearch(props: AssetSearchProps) {
  const t = useTranslations("editor.search");
  const inputRef = useRef<HTMLInputElement>(null);
  const { label, query, isDisabled, onQueryChange } = props;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) =>
    onQueryChange(event.target.value);

  const handleClear = () => {
    onQueryChange("");
    inputRef.current?.focus();
  };

  return (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-faint"
      />
      <Input
        ref={inputRef}
        type="text"
        aria-label={label}
        placeholder={label}
        value={query}
        disabled={isDisabled}
        onChange={handleChange}
        className="h-7 pr-7 pl-7 text-xs md:text-xs"
      />
      {query !== "" && (
        <IconButton
          aria-label={t("clear")}
          size="icon-xs"
          className="absolute top-1/2 right-0.5 -translate-y-1/2"
          onClick={handleClear}
        >
          <X aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}
