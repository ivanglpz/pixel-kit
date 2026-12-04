export type ProjectShareLink =
  | {
      readonly kind: "slug";
      readonly organizationSlug: string;
      readonly projectSlug: string;
    }
  | { readonly kind: "id"; readonly projectId: string };

export function organizationSharePath(slug: string): string {
  return `/o/${encodeURIComponent(slug)}`;
}

export function projectSharePathOf(link: ProjectShareLink): string {
  return link.kind === "slug"
    ? `${organizationSharePath(link.organizationSlug)}/project/${encodeURIComponent(link.projectSlug)}`
    : `/project/${encodeURIComponent(link.projectId)}`;
}

export interface ProjectShareIds {
  readonly projectId: string;
  readonly projectSlug: string | null;
  readonly organizationSlug: string | null;
}

export function toProjectShareLink(ids: ProjectShareIds): ProjectShareLink {
  return ids.projectSlug === null || ids.organizationSlug === null
    ? { kind: "id", projectId: ids.projectId }
    : {
        kind: "slug",
        organizationSlug: ids.organizationSlug,
        projectSlug: ids.projectSlug,
      };
}
