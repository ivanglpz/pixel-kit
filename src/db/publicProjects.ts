import { isEntityId } from "@/domain/ids";
import {
  resolveInitialPageId,
  toPublicPageIndex,
  type PublicProjectIndex,
} from "@/domain/public-project";
import { projectSharePath, type PublicProjectShare } from "@/config/seo";
import { toProjectShareLink } from "@/domain/share-paths";
import type { ServerTiming } from "@/utils/server-timing";
import { withProjectSlug } from "./lazySlugs";
import { getDatabase } from "./ports/database";
import type { AuthorRecord } from "./ports/records";
import { readOrganizationSlug } from "./shareLinks";
import {
  findProjectPage,
  findProjectPageRows,
  type ProjectPageRead,
  type ProjectRevisionRow,
} from "./projectPages";

function readAuthorName(author: AuthorRecord | null): string | null {
  if (author === null) return null;
  const fullName = author.fullName.trim();
  return fullName === "" ? null : fullName;
}

export async function findPublicProjectShare(
  projectId: string,
): Promise<PublicProjectShare | null> {
  if (!isEntityId(projectId)) return null;
  const db = await getDatabase();
  const found = await db.projects.findPublicById(projectId);
  if (found === null) return null;
  const project = await withProjectSlug(db, found.project);
  const organizationSlug =
    found.organizationSlug ??
    (await readOrganizationSlug(db, project.organizationId));
  return {
    id: found.project.id,
    path: projectSharePath(
      toProjectShareLink({
        projectId: found.project.id,
        projectSlug: project.slug,
        organizationSlug,
      }),
    ),
    name: found.project.name,
    authorName: readAuthorName(found.author),
    previewUrl:
      found.project.previewUrl === null ? "" : found.project.previewUrl,
    updatedAt:
      found.project.updatedAt === null
        ? null
        : found.project.updatedAt.toISOString(),
    organization: found.publicOrganization,
  };
}

export type PublicIndexRead =
  | { readonly kind: "ok"; readonly index: PublicProjectIndex }
  | { readonly kind: "not-found" }
  | { readonly kind: "unreadable" };

export async function findPublicProjectIndex(
  projectId: string,
  timing: ServerTiming,
): Promise<PublicIndexRead> {
  if (!isEntityId(projectId)) return { kind: "not-found" };
  const db = await timing.measure("connect", () => getDatabase());
  const [found, pageRows] = await timing.measure("index", () =>
    Promise.all([
      db.projects.findPublicById(projectId),
      findProjectPageRows(projectId),
    ]),
  );
  if (found === null) return { kind: "not-found" };
  const { project } = found;
  if (project.storage !== "nodes") return { kind: "unreadable" };
  const pages = toPublicPageIndex(pageRows);
  return {
    kind: "ok",
    index: {
      id: project.id,
      name: project.name,
      rev: project.rev,
      organizationId: project.organizationId,
      author: found.author,
      pages,
      initialPageId: resolveInitialPageId(pages, project.currentPageId),
    },
  };
}

async function readPublicRevision(
  projectId: string,
): Promise<ProjectRevisionRow | null> {
  const db = await getDatabase();
  const revision = await db.projects.findRevision(projectId);
  if (revision === null || !revision.isPublic) return null;
  return { rev: revision.rev, storage: revision.storage };
}

export async function findPublicPage(
  projectId: string,
  pageId: string,
  rev: number | null,
  timing: ServerTiming,
): Promise<ProjectPageRead<"public">> {
  if (!isEntityId(projectId)) return { kind: "not-found" };
  await timing.measure("connect", () => getDatabase());
  return findProjectPage(
    "public",
    projectId,
    pageId,
    rev,
    () => readPublicRevision(projectId),
    timing,
  );
}
