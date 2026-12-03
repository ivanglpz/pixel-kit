import { isEntityId } from "@/domain/ids";
import { canManageProjects } from "@/domain/organization-permissions";
import type { IProjectSaved } from "@/domain/types";
import { parseProjectChanges } from "@/editor/document";
import { findMembership } from "./organizationMembers";
import { findProjectOrganizationId } from "./projectAccess";
import { applyProjectChanges } from "./projectDocument";

export type ProjectChangesBody =
  | { readonly message: string; readonly data: IProjectSaved }
  | { readonly error: string; readonly rev?: number };

export interface ProjectChangesReply {
  readonly status: number;
  readonly body: ProjectChangesBody;
}

function failure(
  status: number,
  error: string,
  rev?: number,
): ProjectChangesReply {
  return { status, body: rev === undefined ? { error } : { error, rev } };
}

export async function saveProjectChanges(
  userId: string,
  id: unknown,
  rawChanges: unknown,
): Promise<ProjectChangesReply> {
  if (!isEntityId(id)) return failure(400, "Invalid or missing project id");
  const changes = parseProjectChanges(rawChanges);
  if (changes === null) return failure(400, "Invalid changes");

  const organizationId = await findProjectOrganizationId(id);
  if (organizationId === null) return failure(404, "Project not found");

  const membership = await findMembership(userId, organizationId);
  if (membership === null || !canManageProjects(membership.role)) {
    return failure(
      403,
      "Not authorized to update projects in this organization",
    );
  }

  const result = await applyProjectChanges(id, changes);
  switch (result.kind) {
    case "applied":
      return {
        status: 200,
        body: {
          message: "Project changes saved successfully",
          data: result.saved,
        },
      };
    case "conflict":
      return failure(409, "The project was changed somewhere else", result.rev);
    case "not-found":
      return failure(404, "Project not found");
    case "unreadable":
      return failure(
        422,
        `The project data couldn't be read (${result.reason})`,
      );
  }
}
