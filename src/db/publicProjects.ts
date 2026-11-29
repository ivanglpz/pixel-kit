import { isValidObjectId } from "mongoose";
import type { PublicOrganizationLink, PublicProjectShare } from "@/utils/seo";
import { DB_CONNECT } from "./mongodb";
import { Project } from "./schemas/projects";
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
