import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { IProject } from "@/db/schemas/types";
import { useDashboardPrefs } from "@/hooks/useDashboardPrefs";
import { useOrganizations } from "@/hooks/useOrganizations";
import { useProjects } from "@/hooks/useProjects";
import {
  canManageProjects,
  filterProjectsByName,
  resolveActiveOrganization,
  resolveProjectsStatus,
  sortProjects,
} from "@/utils/projectList";
import { Plus } from "lucide-react";
import { useRouter } from "next/router";
import { useState } from "react";
import { CreateProjectDialog } from "./CreateProjectDialog";
import { DeleteProjectDialog } from "./DeleteProjectDialog";
import { ProjectCard } from "./ProjectCard";
import { PROJECT_ROW_GRID_CLASS, ProjectRow } from "./ProjectRow";
import { ProjectsStates } from "./ProjectsStates";
import { ProjectsToolbar } from "./ProjectsToolbar";

export function ProjectsView() {
  const router = useRouter();

  const organizations = useOrganizations();
  const { sort, view } = useDashboardPrefs();

  const [query, setQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<IProject | null>(null);
  const [now] = useState(() => new Date());

  const activeOrganization = router.isReady
    ? resolveActiveOrganization(organizations.data ?? [], router.query.org)
    : null;
  const projects = useProjects(activeOrganization?._id ?? null);

  const role = activeOrganization?.role ?? "member";
  const canCreate = canManageProjects(activeOrganization?.role ?? null);
  const allProjects: readonly IProject[] = projects.data ?? [];
  const visibleProjects = sortProjects(
    filterProjectsByName(allProjects, query),
    sort,
  );
  const status = resolveProjectsStatus({
    isLoading:
      !router.isReady ||
      organizations.isPending ||
      (activeOrganization !== null && projects.isPending),
    isError: organizations.isError || projects.isError,
    projectCount: allProjects.length,
    visibleCount: visibleProjects.length,
  });

  const handleOrganizationChange = (organizationId: string) =>
    router.replace(
      { pathname: "/app", query: { org: organizationId } },
      undefined,
      { shallow: true },
    );
  const handleRetry = () => {
    if (organizations.isError) void organizations.refetch();
    if (projects.isError) void projects.refetch();
  };
  const handleOpenCreate = () => setIsCreateOpen(true);
  const handleClearSearch = () => setQuery("");
  const handleCloseDelete = () => setProjectToDelete(null);

  return (
    <TooltipProvider>
      <div className="min-h-0 overflow-y-auto bg-bg">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
          <div className="sticky top-0 z-10 flex flex-col gap-4 bg-bg pt-6 pb-2">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-base font-semibold">Projects</h1>
              {canCreate && (
                <Button
                  type="button"
                  size="sm"
                  title="New project (N)"
                  aria-keyshortcuts="N"
                  className="bg-brand text-xs text-on-brand hover:bg-brand/90"
                  onClick={handleOpenCreate}
                >
                  <Plus aria-hidden="true" />
                  New project
                </Button>
              )}
            </div>
            <ProjectsToolbar
              activeOrganizationId={activeOrganization?._id ?? null}
              query={query}
              canCreate={canCreate}
              onOrganizationChange={handleOrganizationChange}
              onQueryChange={setQuery}
              onCreate={handleOpenCreate}
            />
          </div>
          <ProjectsStates
            status={status}
            view={view}
            query={query}
            canCreate={canCreate}
            onRetry={handleRetry}
            onCreate={handleOpenCreate}
            onClearSearch={handleClearSearch}
          />
          {status === "ready" && view === "grid" && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4 max-[420px]:grid-cols-1">
              {visibleProjects.map((project) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  role={role}
                  now={now}
                  onDelete={setProjectToDelete}
                />
              ))}
            </div>
          )}
          {status === "ready" &&
            view === "list" &&
            activeOrganization !== null && (
              <div className="flex flex-col">
                <div
                  className={`${PROJECT_ROW_GRID_CLASS} h-8 border-b border-edge bg-bg pr-12 pl-3 text-2xs text-subtle md:pr-3`}
                >
                  <span>Name</span>
                  <span className="hidden md:block">Organization</span>
                  <span>Edited</span>
                </div>
                {visibleProjects.map((project) => (
                  <ProjectRow
                    key={project._id}
                    project={project}
                    role={role}
                    organizationName={activeOrganization.name}
                    now={now}
                    onDelete={setProjectToDelete}
                  />
                ))}
              </div>
            )}
        </div>
      </div>
      <CreateProjectDialog
        open={isCreateOpen}
        defaultOrganizationId={activeOrganization?._id ?? null}
        onOpenChange={setIsCreateOpen}
      />
      <DeleteProjectDialog
        project={projectToDelete}
        onClose={handleCloseDelete}
      />
    </TooltipProvider>
  );
}
