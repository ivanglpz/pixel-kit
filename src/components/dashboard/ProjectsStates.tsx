import { Button } from "@/components/ui/button";
import { buildHomeHref } from "@/utils/organizationRoutes";
import type { ProjectsStatus, ProjectsViewMode } from "@/utils/projectList";
import { Building2, LayoutDashboard, Plus } from "lucide-react";
import Link from "next/link";
import { ProjectsErrorState } from "./ProjectsErrorState";
import { ProjectsLoadingState } from "./ProjectsLoadingState";

interface ProjectsStatesProps {
  readonly status: ProjectsStatus;
  readonly view: ProjectsViewMode;
  readonly query: string;
  readonly organizationName: string | null;
  readonly canCreate: boolean;
  readonly onRetry: () => void;
  readonly onCreate: () => void;
  readonly onClearSearch: () => void;
}
function OrganizationNotFoundState() {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-field">
        <Building2 aria-hidden="true" className="size-5 text-faint" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">Organization not found</p>
        <p className="text-xs text-subtle">
          It may have been deleted or you no longer have access.
        </p>
      </div>
      <Button asChild variant="outline" size="sm" className="text-xs">
        <Link href={buildHomeHref()}>Go to your projects</Link>
      </Button>
    </div>
  );
}

function EmptyProjectsTitle({
  organizationName,
  canCreate,
}: {
  readonly organizationName: string | null;
  readonly canCreate: boolean;
}) {
  if (!canCreate || organizationName === null) {
    return <p className="text-sm font-semibold">No projects yet</p>;
  }
  return (
    <p className="text-sm font-semibold">
      No projects in{" "}
      <span
        className="inline-block max-w-64 truncate align-bottom"
        title={organizationName}
      >
        {organizationName}
      </span>{" "}
      yet
    </p>
  );
}

export function ProjectsStates({
  status,
  view,
  query,
  organizationName,
  canCreate,
  onRetry,
  onCreate,
  onClearSearch,
}: ProjectsStatesProps) {
  return (
    <>
      {status === "loading" && <ProjectsLoadingState view={view} />}
      {status === "error" && <ProjectsErrorState onRetry={onRetry} />}
      {status === "not-found" && <OrganizationNotFoundState />}
      {status === "empty" && (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-field">
            <LayoutDashboard aria-hidden="true" className="size-5 text-faint" />
          </span>
          <div className="flex flex-col gap-1">
            <EmptyProjectsTitle
              organizationName={organizationName}
              canCreate={canCreate}
            />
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
