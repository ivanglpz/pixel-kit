import { useRecentIcons } from "../../hooks/useRecentIcons";
import { useTranslations } from "next-intl";

export function RecentIcons() {
  const t = useTranslations("editor.icons");
  const { clearRecentIcons } = useRecentIcons();

  return (
    <div role="row" className="flex h-8 items-center justify-between">
      <span role="rowheader" className="text-2xs font-medium text-subtle">
        {t("recent")}
      </span>
      <button
        type="button"
        onClick={clearRecentIcons}
        className="rounded-sm px-1 text-2xs text-subtle outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        {t("clear")}
      </button>
    </div>
  );
}
