import { Button } from "@/components/ui/button";
import type { IProject } from "@/domain/types";
import type { DeepReadonly } from "@/domain/readonly";
import { useDashboardPrefs } from "@/features/dashboard/hooks/useDashboardPrefs";
import {
  useOrganizations,
  useRememberOrganization,
} from "@/features/organizations";
import type { OrganizationAvailability } from "@/features/organizations";
import { useRouteRedirect } from "@/hooks/useRouteRedirect";
import { useProjects } from "@/hooks/useProjects";
import { buildNewProjectHref, buildOrganizationHref } from "@/config/routes";
import {
  canManageProjects,
  type OrganizationRole,
} from "@/domain/organization-permissions";
import type { OrganizationSummary } from "@/domain/organizations";
import { findOrganization } from "@/domain/project-list";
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

function useActiveOrganization(organizationId: string | null) {
  const organizations = useOrganizations();

  const activeOrganization = findOrganization(
    organizations.data ?? [],
    organizationId,
  );

  return { organizations, activeOrganization };
}

function useProjectsData(organizationId: string | null, query: string) {
  const router = useRouter();
  const { organizations, activeOrganization } =
    useActiveOrganization(organizationId);
  const { sort, view } = useDashboardPrefs();
  const projects = useProjects(activeOrganization?._id ?? null);

  const isOrganizationMissing =
    router.isReady && organizations.isSuccess && activeOrganization === null;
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

  const retry = () => {
    if (organizations.isError) void organizations.refetch();
    if (projects.isError) void projects.refetch();
  };

  return {
    activeOrganization,
    isOrganizationsLoaded: organizations.isSuccess,
    visibleProjects,
    status,
    view,
    retry,
  };
}

function useProjectsNavigation(activeOrganization: OrganizationSummary | null) {
  const router = useRouter();

  const openCreate = () => {
    if (activeOrganization === null) return;
    void router.push(buildNewProjectHref(activeOrganization._id));
  };
  const changeCreateOpen = (open: boolean) => {
    if (open || activeOrganization === null) return;
    void router.replace(buildOrganizationHref(activeOrganization._id));
  };

  return { openCreate, changeCreateOpen };
}

function useProjectsEffects({
  organizationId,
  isCreatingProject,
  activeOrganization,
  isOrganizationsLoaded,
  canCreate,
}: {
  readonly organizationId: string | null;
  readonly isCreatingProject: boolean;
  readonly activeOrganization: OrganizationSummary | null;
  readonly isOrganizationsLoaded: boolean;
  readonly canCreate: boolean;
}) {
  useRememberOrganization(
    organizationId,
    getOrganizationAvailability(isOrganizationsLoaded, activeOrganization),
  );
  useRouteRedirect(
    getUnallowedNewProjectRedirect(
      isCreatingProject,
      activeOrganization,
      canCreate,
    ),
  );
}

function useProjectsViewState({
  organizationId,
  isCreatingProject,
}: ProjectsViewProps) {
  const [query, setQuery] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<IProject | null>(null);
  const [now] = useState(() => new Date());
  const data = useProjectsData(organizationId, query);
  const { openCreate, changeCreateOpen } = useProjectsNavigation(
    data.activeOrganization,
  );

  const { activeOrganization, isOrganizationsLoaded } = data;
  const role = activeOrganization === null ? "viewer" : activeOrganization.role;
  const canCreate = canManageProjects(activeOrganization?.role ?? null);

  const closeDelete = () => setProjectToDelete(null);
  const clearSearch = () => setQuery("");

  useProjectsEffects({
    organizationId,
    isCreatingProject,
    activeOrganization,
    isOrganizationsLoaded,
    canCreate,
  });

  return {
    ...data,
    query,
    now,
    role,
    canCreate,
    isCreateOpen: isCreatingProject && canCreate,
    projectToDelete,
    setQuery,
    clearSearch,
    setProjectToDelete,
    closeDelete,
    openCreate,
    changeCreateOpen,
  };
}

type ProjectsViewState = DeepReadonly<ReturnType<typeof useProjectsViewState>>;

interface ProjectsStateProps {
  readonly state: ProjectsViewState;
}

interface ProjectsHeaderProps {
  readonly canCreate: boolean;
  readonly activeOrganizationId: string | null;
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  readonly onCreate: () => void;
}

function ProjectsHeader({
  canCreate,
  activeOrganizationId,
  query,
  onQueryChange,
  onCreate,
}: ProjectsHeaderProps) {
  const t = useTranslations("dashboard");
  return (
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
            onClick={onCreate}
          >
            <Plus aria-hidden="true" />
            {t("empty.newProject")}
          </Button>
        )}
      </div>
      <InvitationsBanner />
      <ProjectsToolbar
        activeOrganizationId={activeOrganizationId}
        query={query}
        canCreate={canCreate}
        onQueryChange={onQueryChange}
        onCreate={onCreate}
      />
    </div>
  );
}

interface ProjectsCollectionProps {
  readonly projects: readonly IProject[];
  readonly role: OrganizationRole;
  readonly now: Date;
  readonly onDelete: (project: IProject) => void;
}

function ProjectsGrid({
  projects,
  role,
  now,
  onDelete,
}: ProjectsCollectionProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4 max-[420px]:grid-cols-1">
      {projects.map((project) => (
        <ProjectCard
          key={project._id}
          project={project}
          role={role}
          now={now}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

function ProjectsList({
  projects,
  role,
  now,
  organizationName,
  onDelete,
}: ProjectsCollectionProps & { readonly organizationName: string }) {
  const t = useTranslations("dashboard");
  return (
    <div className="flex flex-col">
      <div
        className={`${PROJECT_ROW_GRID_CLASS} h-8 border-b border-edge bg-bg pr-12 pl-3 text-2xs text-subtle md:pr-3`}
      >
        <span>{t("columns.name")}</span>
        <span className="hidden md:block">{t("columns.organization")}</span>
        <span>{t("columns.edited")}</span>
      </div>
      {projects.map((project) => (
        <ProjectRow
          key={project._id}
          project={project}
          role={role}
          organizationName={organizationName}
          now={now}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

function ProjectsResults({ state }: ProjectsStateProps) {
  const { status, view, activeOrganization } = state;
  if (status !== "ready") return null;
  if (view === "grid") {
    return (
      <ProjectsGrid
        projects={state.visibleProjects}
        role={state.role}
        now={state.now}
        onDelete={state.setProjectToDelete}
      />
    );
  }
  if (activeOrganization === null) return null;
  return (
    <ProjectsList
      projects={state.visibleProjects}
      role={state.role}
      now={state.now}
      organizationName={activeOrganization.name}
      onDelete={state.setProjectToDelete}
    />
  );
}

function ProjectsContent({ state }: ProjectsStateProps) {
  const { activeOrganization } = state;
  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
        <ProjectsHeader
          canCreate={state.canCreate}
          activeOrganizationId={activeOrganization?._id ?? null}
          query={state.query}
          onQueryChange={state.setQuery}
          onCreate={state.openCreate}
        />
        <ProjectsStates
          status={state.status}
          view={state.view}
          query={state.query}
          organizationName={activeOrganization?.name ?? null}
          canCreate={state.canCreate}
          onRetry={state.retry}
          onCreate={state.openCreate}
          onClearSearch={state.clearSearch}
        />
        <ProjectsResults state={state} />
      </div>
    </div>
  );
}

function ProjectsDialogs({ state }: ProjectsStateProps) {
  return (
    <>
      <CreateProjectDialog
        open={state.isCreateOpen}
        defaultOrganizationId={state.activeOrganization?._id ?? null}
        onOpenChange={state.changeCreateOpen}
      />
      <DeleteProjectDialog
        project={state.projectToDelete}
        onClose={state.closeDelete}
      />
    </>
  );
}

export function ProjectsView(props: ProjectsViewProps) {
  const state = useProjectsViewState(props);

  return (
    <>
      <ProjectsContent state={state} />
      <ProjectsDialogs state={state} />
    </>
  );
}
