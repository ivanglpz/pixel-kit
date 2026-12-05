import { isEntityId } from "@/domain/ids";
import {
  isProjectPromptRejected,
  readProjectPromptPatch,
} from "@/domain/project-prompt";
import type { IProjectSaved } from "@/domain/types";
import { getDatabase } from "./ports/database";
import type { CoverPagePatch, ProjectDetailsPatch } from "./ports/records";
import { findProjectOrganizationId } from "./projectAccess";
import { canManageProjectsIn } from "./projectManagerAccess";
import { toProjectSaved } from "./projectResponse";

export type ProjectDetailsBody =
  | { readonly message: string; readonly data: IProjectSaved }
  | { readonly error: string };

export interface ProjectDetailsReply {
  readonly status: number;
  readonly body: ProjectDetailsBody;
}

function failure(status: number, error: string): ProjectDetailsReply {
  return { status, body: { error } };
}

function readFilledText(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function readCoverPagePatch(
  body: Readonly<Record<string, unknown>>,
): CoverPagePatch {
  if (!Object.hasOwn(body, "coverPageId")) return { kind: "keep" };
  const value = body.coverPageId;
  if (value === null) return { kind: "set", pageId: null };
  const pageId = readFilledText(value);
  return pageId === null ? { kind: "keep" } : { kind: "set", pageId };
}

export function readDetailsPatch(
  body: Readonly<Record<string, unknown>>,
): ProjectDetailsPatch {
  return {
    name: readFilledText(body.name),
    previewUrl: readFilledText(body.previewUrl),
    coverPage: readCoverPagePatch(body),
    isPublic: typeof body.isPublic === "boolean" ? body.isPublic : null,
    prompt: readProjectPromptPatch(body),
  };
}

export async function updateProjectDetails(
  userId: string,
  body: Readonly<Record<string, unknown>>,
): Promise<ProjectDetailsReply> {
  const id = body._id;
  if (!isEntityId(id)) return failure(400, "Invalid or missing project id");

  const organizationId = await findProjectOrganizationId(id);
  if (organizationId === null) return failure(404, "Project not found");
  if (isProjectPromptRejected(body)) return failure(400, "Prompt too long");
  if (!(await canManageProjectsIn(userId, organizationId))) {
    return failure(
      403,
      "Not authorized to update projects in this organization",
    );
  }

  const db = await getDatabase();
  const updated = await db.projects.updateDetails(id, readDetailsPatch(body));
  return updated === null
    ? failure(404, "Project not found")
    : {
        status: 200,
        body: {
          message: "Project updated successfully",
          data: toProjectSaved(updated.id, updated.rev, updated.updatedAt),
        },
      };
}
