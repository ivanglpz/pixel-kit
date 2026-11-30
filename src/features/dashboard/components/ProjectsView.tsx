import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { IProject } from "@/db/ports/records";
import { useDashboardPrefs } from "@/features/dashboard/hooks/useDashboardPrefs";
import type { OrganizationAvailability } from "@/hooks/useLastOrganization";
import { useRememberOrganization } from "@/hooks/useLastOrganization";
import { useRouteRedirect } from "@/hooks/useRouteRedirect";
import { useOrganizations } from "@/hooks/useOrganizations";
import { useProjects } from "@/hooks/useProjects";
import {
  buildNewProjectHref,
  buildOrganizationHref,
} from "@/utils/organizationRoutes";
import { canManageProjects } from "@/utils/organizationPermissions";
import type { OrganizationSummary } from "@/utils/organizations";
import { findOrganization } from "@/utils/projectList";
import {
  filterProjectsByName,
  resolveProjectsStatus,
  sortProjects,
} from "@/features/dashboard/utils/project-list";
import { Plus } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/router";
import { useState } from "react";
import { CreateProjectDialog } from "./CreateProjectDialog";
import { DeleteProjectDialog } from "./DeleteProjectDialog";
import { InvitationsBanner } from "./InvitationsBanner";
import { ProjectCard } from "./ProjectCard";
import { PROJECT_ROW_GRID_CLASS, ProjectRow } from "./ProjectRow";
import { ProjectsStates } from "./ProjectsStates";
import { ProjectsToolbar } from "./ProjectsToolbar";
import { useTranslations } from "next-intl";

interface ProjectsViewProps {
  readonly organizationId: string | null;
  readonly isCreatingProject: boolean;
}

function getOrganizationAvailability(
  isLoaded: boolean,
  organization: OrganizationSummary | null,
): OrganizationAvailability {
  if (!isLoaded) return "pending";
  return organization === null ? "unavailable" : "available";
}

function getUnallowedNewProjectRedirect(
  isCreatingProject: boolean,
  organization: OrganizationSummary | null,
  canCreate: boolean,
): Route | null {
  if (!isCreatingProject || organization === null || canCreate) return null;
  return buildOrganizationHref(organization._id);
}

export function ProjectsView({
  organizationId,
  isCreatingProject,
}: ProjectsViewProps) {
  const t = useTranslations("dashboard");
  const router = useRouter();

  const organizations = useOrganizations();
  const { sort, view } = useDashboardPrefs();

  const [query, setQuery] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<IProject | null>(null);
  const [now] = useState(() => new Date());

  const projects = useProjects(
    findOrganization(organizations.data ?? [], organizationId)?._id ?? null,
  );

  const activeOrganization = findOrganization(
    organizations.data ?? [],
    organizationId,
  );
  const isOrganizationMissing =
    router.isReady && organizations.isSuccess && activeOrganization === null;
  const role = activeOrganization === null ? "viewer" : activeOrganization.role;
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
    isOrganizationMissing,
    projectCount: allProjects.length,
    visibleCount: visibleProjects.length,
  });

  const handleRetry = () => {
    if (organizations.isError) void organizations.refetch();
    if (projects.isError) void projects.refetch();
  };
  const handleOpenCreate = () => {
    if (activeOrganization === null) return;
    void router.push(buildNewProjectHref(activeOrganization._id));
  };
  const handleCreateOpenChange = (open: boolean) => {
    if (open || activeOrganization === null) return;
    void router.replace(buildOrganizationHref(activeOrganization._id));
  };
  const handleClearSearch = () => setQuery("");
  const handleCloseDelete = () => setProjectToDelete(null);

  useRememberOrganization(
    organizationId,
    getOrganizationAvailability(organizations.isSuccess, activeOrganization),
  );
  useRouteRedirect(
    getUnallowedNewProjectRedirect(
      isCreatingProject,
      activeOrganization,
      canCreate,
    ),
  );

  return (
    <TooltipProvider>
      <div className="min-h-0 overflow-y-auto bg-bg">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
          <div className="sticky top-0 z-10 flex flex-col gap-4 bg-bg pt-6 pb-2">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-base font-semibold">{t("projects")}</h1>
              {canCreate && (
                <Button
                  type="button"
                  size="sm"
                  title={t("newProjectShortcut")}
                  aria-keyshortcuts="N"
                  className="bg-brand text-xs text-on-brand hover:bg-brand/90"
                  onClick={handleOpenCreate}
                >
                  <Plus aria-hidden="true" />
                  {t("empty.newProject")}
                </Button>
              )}
            </div>
            <InvitationsBanner />
            <ProjectsToolbar
              activeOrganizationId={activeOrganization?._id ?? null}
              query={query}
              canCreate={canCreate}
              onQueryChange={setQuery}
              onCreate={handleOpenCreate}
            />
          </div>
          <ProjectsStates
            status={status}
            view={view}
            query={query}
            organizationName={activeOrganization?.name ?? null}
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
                  <span>{t("columns.name")}</span>
                  <span className="hidden md:block">
                    {t("columns.organization")}
                  </span>
                  <span>{t("columns.edited")}</span>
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
        open={isCreatingProject && canCreate}
        defaultOrganizationId={activeOrganization?._id ?? null}
        onOpenChange={handleCreateOpenChange}
      />
      <DeleteProjectDialog
        project={projectToDelete}
        onClose={handleCloseDelete}
      />
    </TooltipProvider>
  );
}
