import type { ProjectsViewMode } from "@/utils/projectList";
import { useTranslations } from "next-intl";

const SKELETON_COUNT = 8;
const SKELETON_KEYS = Array.from(
  { length: SKELETON_COUNT },
  (_, index) => `skeleton-${index}`,
);

export function ProjectsLoadingState({
  view,
}: {
  readonly view: ProjectsViewMode;
}) {
  const t = useTranslations("dashboard");
  const isGrid = view === "grid";
  return (
    <div
      role="status"
      className={
        isGrid
          ? "grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4 max-[420px]:grid-cols-1"
          : "flex flex-col"
      }
    >
      <span className="sr-only">{t("loading")}</span>
      {SKELETON_KEYS.map((key) =>
        isGrid ? (
          <div
            key={key}
            aria-hidden="true"
            className="animate-pulse overflow-hidden rounded-xl border border-edge bg-panel motion-reduce:animate-none"
          >
            <div className="aspect-[16/10] bg-field" />
            <div className="flex flex-col gap-2 p-3">
              <div className="h-3 w-2/3 rounded-sm bg-field" />
              <div className="h-2.5 w-1/3 rounded-sm bg-field" />
            </div>
          </div>
        ) : (
          <div
            key={key}
            aria-hidden="true"
            className="flex h-14 animate-pulse items-center gap-3 border-b border-edge px-3 motion-reduce:animate-none"
          >
            <div className="h-8 w-12 rounded-md bg-field" />
            <div className="h-3 w-1/3 rounded-sm bg-field" />
          </div>
        ),
      )}
    </div>
  );
}
