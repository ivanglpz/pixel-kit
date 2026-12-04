import type { AgentContext } from "@/db/accessTokens";
import { loadAgentDocument } from "@/db/agentProjects";
import { findMembership, type Membership } from "@/db/organizationMembers";
import {
  authorizeProject,
  findProjectOrganizationId,
  type AllowedProjectAccess,
  type ProjectPermission,
} from "@/db/projectAccess";
import { getPage, type DocumentState, type PageState } from "@/editor/agent";
import { AgentToolError } from "./define-tool";

export interface LoadedProject {
  readonly access: AllowedProjectAccess;
  readonly doc: DocumentState;
  readonly rev: number;
  readonly name: string;
}

export function projectNotFound(projectId: string): AgentToolError {
  return new AgentToolError(
    "not_found",
    `project "${projectId}" doesn't exist or you don't have access. Call list_projects to see your projects.`,
  );
}

export function isOrganizationAllowed(
  ctx: AgentContext,
  organizationId: string,
): boolean {
  return ctx.organizationId === null || ctx.organizationId === organizationId;
}

export async function requireOrganization(
  ctx: AgentContext,
  organizationId: string,
): Promise<Membership> {
  const membership = isOrganizationAllowed(ctx, organizationId)
    ? await findMembership(ctx.userId, organizationId)
    : null;
  if (membership === null) {
    throw new AgentToolError(
      "not_found",
      `organization "${organizationId}" doesn't exist or you aren't a member. Call list_organizations to see yours.`,
    );
  }
  return membership;
}

export async function requireProjectAccess(
  ctx: AgentContext,
  projectId: string,
  permission: ProjectPermission,
): Promise<AllowedProjectAccess> {
  if (ctx.organizationId !== null) {
    const organizationId = await findProjectOrganizationId(projectId);
    if (organizationId === null || organizationId !== ctx.organizationId) {
      throw projectNotFound(projectId);
    }
  }
  const access = await authorizeProject(ctx.userId, projectId, permission);
  if (access.kind === "not-found") throw projectNotFound(projectId);
  if (access.kind === "forbidden") {
    throw new AgentToolError(
      "forbidden",
      `your role (${access.role}) can't edit project "${projectId}". Ask an owner or admin for access.`,
    );
  }
  return access;
}

export async function requireProject(
  ctx: AgentContext,
  projectId: string,
): Promise<LoadedProject> {
  const access = await requireProjectAccess(ctx, projectId, "view");
  const loaded = await loadAgentDocument(access);
  if (loaded.kind === "not-found") throw projectNotFound(projectId);
  if (loaded.kind === "unreadable") {
    throw new AgentToolError(
      "unreadable",
      `project "${projectId}" couldn't be read (${loaded.reason}). Open it in the pixel-kit editor once to repair it.`,
    );
  }
  return { access, doc: loaded.doc, rev: loaded.rev, name: loaded.name };
}

export function requirePage(project: LoadedProject, pageId: string): PageState {
  const page = getPage(project.doc, pageId);
  if (page === null) {
    throw new AgentToolError(
      "not_found",
      `page "${pageId}" isn't in project "${project.access.projectId}". Call get_project to list its pages.`,
    );
  }
  return page;
}
