import type { IProject } from "@/db/ports/records";
import type { Route } from "next";
import type { OrganizationRole } from "./organizationPermissions";
import { canManageProjects } from "./organizationPermissions";
import type { OrganizationSummary } from "./organizations";

export type ProjectSort = "edited" | "name-asc" | "name-desc" | "created";

export type ProjectsViewMode = "grid" | "list";

export type ProjectActionId =
  | "open"
  | "open-new-tab"
  | "rename"
  | "duplicate"
  | "toggle-public"
  | "copy-link"
  | "delete";

export type ProjectsStatus =
  | "loading"
  | "error"
  | "not-found"
  | "empty"
  | "no-results"
  | "ready";

export interface ProjectAction {
  readonly id: ProjectActionId;
}

export const PROJECT_SORTS: readonly ProjectSort[] = [
  "edited",
  "name-asc",
  "name-desc",
  "created",
];

const SORT_COMPARATORS: Readonly<
  Record<ProjectSort, (a: ProjectSortFields, b: ProjectSortFields) => number>
> = {
  edited: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  created: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  "name-asc": (a, b) => a.name.localeCompare(b.name),
  "name-desc": (a, b) => b.name.localeCompare(a.name),
};

type ProjectSortFields = Pick<IProject, "name" | "updatedAt" | "createdAt">;

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function filterProjectsByName<T extends Pick<IProject, "name">>(
  projects: readonly T[],
  query: string,
): readonly T[] {
  const normalizedQuery = normalizeSearchText(query);
  if (normalizedQuery === "") return projects;
  return projects.filter((project) =>
    normalizeSearchText(project.name).includes(normalizedQuery),
  );
}

export function sortProjects<T extends ProjectSortFields>(
  projects: readonly T[],
  sort: ProjectSort,
): readonly T[] {
  return projects.toSorted(SORT_COMPARATORS[sort]);
}

export function buildProjectActions(
  role: OrganizationRole | null,
): readonly (readonly ProjectAction[])[] {
  const viewActions: readonly ProjectAction[] = [
    { id: "open" },
    { id: "open-new-tab" },
  ];
  const copyAction: ProjectAction = { id: "copy-link" };
  if (!canManageProjects(role)) return [[...viewActions, copyAction]];

  return [
    viewActions,
    [
      { id: "rename" },
      { id: "duplicate" },
      { id: "toggle-public" },
      copyAction,
    ],
    [{ id: "delete" }],
  ];
}

export function findOrganization(
  organizations: readonly OrganizationSummary[],
  organizationId: string | null,
): OrganizationSummary | null {
  return (
    organizations.find((organization) => organization._id === organizationId) ??
    null
  );
}

export function resolveProjectsStatus({
  isLoading,
  isError,
  isOrganizationMissing,
  projectCount,
  visibleCount,
}: {
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly isOrganizationMissing: boolean;
  readonly projectCount: number;
  readonly visibleCount: number;
}): ProjectsStatus {
  if (isError) return "error";
  if (isOrganizationMissing) return "not-found";
  if (isLoading) return "loading";
  if (projectCount === 0) return "empty";
  if (visibleCount === 0) return "no-results";
  return "ready";
}

export function buildProjectHref(projectId: string): Route {
  return `/app/project/${projectId}` as Route;
}

export function buildProjectShareUrl(
  origin: string,
  projectId: string,
  isPublic: boolean,
): string {
  return `${origin}${isPublic ? "/project/" : "/app/project/"}${projectId}`;
}

export function hasProjectPreview(previewUrl: string): boolean {
  return previewUrl !== "" && previewUrl !== "./default_bg.png";
}
