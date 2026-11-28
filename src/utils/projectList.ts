import type { IProject } from "@/db/schemas/types";
import type { Route } from "next";
import type {
  OrganizationRole,
  OrganizationSummary,
} from "@/services/organizations";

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
  | "empty"
  | "no-results"
  | "ready";

export interface ProjectAction {
  readonly id: ProjectActionId;
  readonly label: string;
}

export const PROJECT_SORT_LABELS: Readonly<Record<ProjectSort, string>> = {
  edited: "Last edited",
  "name-asc": "Name A to Z",
  "name-desc": "Name Z to A",
  created: "Created",
};

export const PROJECT_SORT_OPTIONS: readonly {
  readonly value: ProjectSort;
  readonly label: string;
}[] = (["edited", "name-asc", "name-desc", "created"] as const).map(
  (value) => ({ value, label: PROJECT_SORT_LABELS[value] }),
);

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

export function canManageProjects(role: OrganizationRole | null): boolean {
  return role === "owner" || role === "admin";
}

export function buildProjectActions(
  role: OrganizationRole | null,
  isPublic: boolean,
): readonly (readonly ProjectAction[])[] {
  const viewActions: readonly ProjectAction[] = [
    { id: "open", label: "Open" },
    { id: "open-new-tab", label: "Open in new tab" },
  ];
  const copyAction: ProjectAction = { id: "copy-link", label: "Copy link" };
  if (!canManageProjects(role)) return [[...viewActions, copyAction]];

  return [
    viewActions,
    [
      { id: "rename", label: "Rename" },
      { id: "duplicate", label: "Duplicate" },
      {
        id: "toggle-public",
        label: isPublic ? "Make private" : "Make public",
      },
      copyAction,
    ],
    [{ id: "delete", label: "Delete" }],
  ];
}

export function resolveActiveOrganization(
  organizations: readonly OrganizationSummary[],
  organizationParam: string | string[] | undefined,
): OrganizationSummary | null {
  const requested =
    typeof organizationParam === "string"
      ? organizations.find(
          (organization) => organization._id === organizationParam,
        )
      : null;
  return requested ?? organizations[0] ?? null;
}

export function resolveProjectsStatus({
  isLoading,
  isError,
  projectCount,
  visibleCount,
}: {
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly projectCount: number;
  readonly visibleCount: number;
}): ProjectsStatus {
  if (isError) return "error";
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
