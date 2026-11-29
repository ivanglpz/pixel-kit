import { useRecentIcons } from "../../hooks/useRecentIcons";

export function RecentIcons() {
  const { clearRecentIcons } = useRecentIcons();

  return (
    <div role="row" className="flex h-8 items-center justify-between">
      <span role="rowheader" className="text-2xs font-medium text-subtle">
        Recent
      </span>
      <button
        type="button"
        onClick={clearRecentIcons}
        className="rounded-sm px-1 text-2xs text-subtle outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        Clear
      </button>
    </div>
  );
}
