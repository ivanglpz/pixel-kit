import { isValidObjectId } from "mongoose";
import {
  resolveInitialPageId,
  toPublicPageIndex,
  type PublicAuthor,
  type PublicProjectIndex,
} from "@/utils/public-project";
import type { PublicOrganizationLink, PublicProjectShare } from "@/utils/seo";
import type { ServerTiming } from "@/utils/server-timing";
import { DB_CONNECT } from "./mongodb";
import { resolveStoredRev } from "./projectDocument";
import {
  findProjectPage,
  findProjectPageRows,
  type ProjectPageRead,
  type ProjectRevisionRow,
} from "./projectPages";
import { Project, type ProjectStorage } from "./schemas/projects";
import "./schemas/organizations";
import "./schemas/users";

interface PublicProjectRow {
  readonly _id: unknown;
  readonly name?: unknown;
  readonly previewUrl?: unknown;
  readonly updatedAt?: unknown;
  readonly createdBy?: { readonly fullName?: unknown } | null;
  readonly organization?: {
    readonly name?: unknown;
    readonly slug?: unknown;
  } | null;
}

function readOrganizationLink(
  row: PublicProjectRow,
): PublicOrganizationLink | null {
  const organization = row.organization;
  if (typeof organization?.slug !== "string") return null;
  return {
    name: typeof organization.name === "string" ? organization.name : "",
    slug: organization.slug,
  };
}

function readAuthorName(row: PublicProjectRow): string | null {
  const fullName = row.createdBy?.fullName;
  return typeof fullName === "string" && fullName.trim() !== ""
    ? fullName.trim()
    : null;
}

function readUpdatedAt(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  return typeof value === "string" ? value : null;
}

export async function findPublicProjectShare(
  projectId: string,
): Promise<PublicProjectShare | null> {
  if (!isValidObjectId(projectId)) return null;
  await DB_CONNECT();
  const row = await Project.findOne({ _id: projectId, isPublic: true })
    .select({
      name: 1,
      previewUrl: 1,
      updatedAt: 1,
      createdBy: 1,
      organization: 1,
    })
    .populate({ path: "createdBy", select: "fullName -_id" })
    .populate({
      path: "organization",
      select: "name slug -_id",
      match: { isPublic: true, slug: { $type: "string" } },
    })
    .lean<PublicProjectRow>();
  if (row === null) return null;
  return {
    id: String(row._id),
    name: typeof row.name === "string" ? row.name : "",
    authorName: readAuthorName(row),
    previewUrl: typeof row.previewUrl === "string" ? row.previewUrl : "",
    updatedAt: readUpdatedAt(row.updatedAt),
    organization: readOrganizationLink(row),
  };
}

interface PublicIndexRow {
  readonly _id: unknown;
  readonly name?: unknown;
  readonly rev?: number;
  readonly storage?: ProjectStorage;
  readonly currentPageId?: string | null;
  readonly organization?: unknown;
  readonly createdBy?: {
    readonly fullName?: unknown;
    readonly photoUrl?: unknown;
  } | null;
}

export type PublicIndexRead =
  | { readonly kind: "ok"; readonly index: PublicProjectIndex }
  | { readonly kind: "not-found" }
  | { readonly kind: "unreadable" };

function readAuthor(row: PublicIndexRow): PublicAuthor | null {
  const fullName = row.createdBy?.fullName;
  if (typeof fullName !== "string") return null;
  const photoUrl = row.createdBy?.photoUrl;
  return {
    fullName,
    photoUrl: typeof photoUrl === "string" ? photoUrl : null,
  };
}

function readOrganizationId(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

export async function findPublicProjectIndex(
  projectId: string,
  timing: ServerTiming,
): Promise<PublicIndexRead> {
  if (!isValidObjectId(projectId)) return { kind: "not-found" };
  await timing.measure("connect", () => DB_CONNECT());
  const [project, pageRows] = await timing.measure("index", () =>
    Promise.all([
      Project.findOne({ _id: projectId, isPublic: true })
        .select({
          name: 1,
          rev: 1,
          storage: 1,
          currentPageId: 1,
          organization: 1,
          createdBy: 1,
        })
        .populate({ path: "createdBy", select: "fullName photoUrl -_id" })
        .lean<PublicIndexRow>(),
      findProjectPageRows(projectId),
    ]),
  );
  if (project === null) return { kind: "not-found" };
  if (project.storage !== "nodes" || typeof project.name !== "string") {
    return { kind: "unreadable" };
  }
  const pages = toPublicPageIndex(pageRows);
  return {
    kind: "ok",
    index: {
      id: String(project._id),
      name: project.name,
      rev: resolveStoredRev(project),
      organizationId: readOrganizationId(project.organization),
      author: readAuthor(project),
      pages,
      initialPageId: resolveInitialPageId(
        pages,
        typeof project.currentPageId === "string"
          ? project.currentPageId
          : null,
      ),
    },
  };
}

function readPublicRevision(
  projectId: string,
): Promise<ProjectRevisionRow | null> {
  return Project.findOne({ _id: projectId, isPublic: true })
    .select({ rev: 1, storage: 1 })
    .lean<ProjectRevisionRow>()
    .exec();
}

export async function findPublicPage(
  projectId: string,
  pageId: string,
  rev: number | null,
  timing: ServerTiming,
): Promise<ProjectPageRead<"public">> {
  if (!isValidObjectId(projectId)) return { kind: "not-found" };
  await timing.measure("connect", () => DB_CONNECT());
  return findProjectPage(
    "public",
    projectId,
    pageId,
    rev,
    () => readPublicRevision(projectId),
    timing,
  );
}
