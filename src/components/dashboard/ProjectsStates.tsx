import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ProjectsStatus, ProjectsViewMode } from "@/utils/projectList";
import { LayoutDashboard, Plus } from "lucide-react";

const SKELETON_COUNT = 8;
const SKELETON_KEYS = Array.from(
  { length: SKELETON_COUNT },
  (_, index) => `skeleton-${index}`,
);

interface ProjectsStatesProps {
  readonly status: ProjectsStatus;
  readonly view: ProjectsViewMode;
  readonly query: string;
  readonly canCreate: boolean;
  readonly onRetry: () => void;
  readonly onCreate: () => void;
  readonly onClearSearch: () => void;
}

function LoadingState({ view }: { readonly view: ProjectsViewMode }) {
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
      <span className="sr-only">Loading projects</span>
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

export function ProjectsStates({
  status,
  view,
  query,
  canCreate,
  onRetry,
  onCreate,
  onClearSearch,
}: ProjectsStatesProps) {
  return (
    <>
      {status === "loading" && <LoadingState view={view} />}
      {status === "error" && (
        <Alert
          variant="destructive"
          className="flex max-w-md items-center justify-between gap-3"
        >
          <span>We couldn&apos;t load your projects.</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs text-text"
            onClick={onRetry}
          >
            Try again
          </Button>
        </Alert>
      )}
      {status === "empty" && (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-field">
            <LayoutDashboard aria-hidden="true" className="size-5 text-faint" />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold">No projects yet</p>
            <p className="text-xs text-subtle">
              {canCreate
                ? "Create your first project to start designing."
                : "Projects created in this organization will show up here."}
            </p>
          </div>
          {canCreate && (
            <Button
              type="button"
              size="sm"
              className="bg-brand text-xs text-on-brand hover:bg-brand/90"
              onClick={onCreate}
            >
              <Plus aria-hidden="true" />
              New project
            </Button>
          )}
        </div>
      )}
      {status === "no-results" && (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <p className="text-xs text-subtle">
            No projects match &quot;{query.trim()}&quot;.
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={onClearSearch}
          >
            Clear search
          </Button>
        </div>
      )}
    </>
  );
}
