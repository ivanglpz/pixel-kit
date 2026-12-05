import { isEntityId } from "@/domain/ids";
import { checkShareSlug, type ShareSlugError } from "@/domain/share-slug";
import { getDatabase } from "./ports/database";
import { findProjectOrganizationId } from "./projectAccess";
import { canManageProjectsIn } from "./projectManagerAccess";
import { readOrganizationSlug } from "./shareLinks";
import { transactOrSlugTaken } from "./slugRetry";

export interface ProjectSlugData {
  readonly _id: string;
  readonly slug: string;
  readonly organizationSlug: string | null;
}

export type ProjectSlugBody =
  | { readonly message: string; readonly data: ProjectSlugData }
  | {
      readonly error: string;
      readonly reason?: ShareSlugError | "slug-taken";
    };

export interface ProjectSlugReply {
  readonly status: number;
  readonly body: ProjectSlugBody;
}

function failure(
  status: number,
  error: string,
  reason?: ShareSlugError | "slug-taken",
): ProjectSlugReply {
  return {
    status,
    body: reason === undefined ? { error } : { error, reason },
  };
}

export async function updateProjectSlug(
  userId: string,
  body: Readonly<Record<string, unknown>>,
): Promise<ProjectSlugReply> {
  const id = body._id;
  if (!isEntityId(id)) return failure(400, "Invalid or missing project id");
  const check = checkShareSlug("project", body.slug);
  if (check.kind === "invalid") {
    return failure(400, "Invalid project address", check.reason);
  }
  const organizationId = await findProjectOrganizationId(id);
  if (organizationId === null) return failure(404, "Project not found");
  if (!(await canManageProjectsIn(userId, organizationId))) {
    return failure(
      403,
      "Not authorized to update projects in this organization",
    );
  }
  const db = await getDatabase();
  const result = await transactOrSlugTaken(db, (tx) =>
    tx.projects.setSlug(id, check.slug),
  );
  if (result.kind === "slug-taken") {
    return failure(409, "That address is already taken", "slug-taken");
  }
  if (result.kind === "not-found") return failure(404, "Project not found");
  return {
    status: 200,
    body: {
      message: "Project address updated successfully",
      data: {
        _id: result.project.id,
        slug: check.slug,
        organizationSlug: await readOrganizationSlug(db, organizationId),
      },
    },
  };
}
