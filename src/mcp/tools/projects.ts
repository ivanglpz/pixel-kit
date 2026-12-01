import { captureServerEvent } from "@/analytics/server";
import {
  listOrganizationProjects,
  renameAgentProject,
} from "@/db/agentProjects";
import { createProjectWithFirstPage } from "@/db/projectCreation";
import { deleteProjectWithDocuments } from "@/db/projectDeletion";
import {
  canDeleteProjectsByAgent,
  canManageProjects,
} from "@/domain/organization-permissions";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { sanitizeInput } from "@/utils/sanitize";
import { AgentToolError, defineTool } from "../define-tool";
import { toToon } from "../encode";
import {
  requireOrganization,
  requireProject,
  requireProjectAccess,
} from "../project-context";
import {
  DEFAULT_LIST_LIMIT,
  idSchema,
  limitSchema,
  MAX_LIST_LIMIT,
  nameSchema,
  organizationIdSchema,
  projectIdSchema,
  querySchema,
} from "../schemas";

export const listProjectsTool = defineTool({
  name: "list_projects",
  access: "read",
  openWorld: false,
  cost: DEFAULT_CALL_COST,
  title: "List projects",
  description:
    "Lists the projects of an organization, most recently updated first. Filter by name with query and page with the returned nextCursor.",
  input: {
    organizationId: organizationIdSchema,
    query: querySchema.describe("Part of the project name, or null for all"),
    limit: limitSchema(MAX_LIST_LIMIT, DEFAULT_LIST_LIMIT),
    cursor: idSchema
      .nullable()
      .default(null)
      .describe("nextCursor from a previous call, or null for the first page"),
  },
  run: async (ctx, input) => {
    const membership = await requireOrganization(ctx, input.organizationId);
    const page = await listOrganizationProjects({
      organizationId: membership.organizationId,
      query: input.query,
      limit: input.limit,
      cursor: input.cursor,
    });
    return {
      text: toToon({
        projects: page.projects,
        nextCursor: page.nextCursor,
      }),
    };
  },
});

export const getProjectTool = defineTool({
  name: "get_project",
  access: "read",
  openWorld: false,
  cost: DEFAULT_CALL_COST,
  title: "Get project",
  description:
    "Returns a project's name, its current rev and its pages (id, name, order, color, nodeCount). Use a pageId with get_page_tree.",
  input: { projectId: projectIdSchema },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    return {
      text: toToon({
        id: project.access.projectId,
        name: project.name,
        rev: project.rev,
        canEdit: project.access.canEdit,
        currentPageId: project.doc.currentPageId,
        pages: project.doc.pages.map((page, order) => ({
          id: page.id,
          name: page.name,
          order,
          color: page.color,
          nodeCount: Object.keys(page.nodes).length,
        })),
      }),
    };
  },
});

export const createProjectTool = defineTool({
  name: "create_project",
  access: "write",
  openWorld: false,
  cost: DEFAULT_CALL_COST,
  title: "Create project",
  description:
    'Creates a project with one empty page ("Page 1") in an organization and returns projectId, pageId and rev. Fill the page with apply_operations.',
  input: {
    organizationId: organizationIdSchema,
    name: nameSchema.describe("Project name"),
  },
  run: async (ctx, input) => {
    const membership = await requireOrganization(ctx, input.organizationId);
    if (!canManageProjects(membership.role)) {
      throw new AgentToolError(
        "forbidden",
        `your role (${membership.role}) can't create projects in this organization. Ask an owner or admin.`,
      );
    }
    const created = await createProjectWithFirstPage({
      name: sanitizeInput(input.name),
      organizationId: membership.organizationId,
      userId: ctx.userId,
    });
    await captureServerEvent("design_created", ctx.userId, ctx.clientIp, {
      source: "mcp",
    });
    return {
      text: toToon({
        projectId: created.projectId,
        pageId: created.pageId,
        rev: created.rev,
      }),
    };
  },
});

export const renameProjectTool = defineTool({
  name: "rename_project",
  access: "write",
  openWorld: false,
  cost: DEFAULT_CALL_COST,
  title: "Rename project",
  description: "Changes a project's name.",
  input: {
    projectId: projectIdSchema,
    name: nameSchema.describe("New project name"),
  },
  run: async (ctx, input) => {
    const access = await requireProjectAccess(ctx, input.projectId, "edit");
    const name = sanitizeInput(input.name);
    const renamed = await renameAgentProject(access, name);
    if (renamed === "not-found") {
      throw new AgentToolError(
        "not_found",
        `project "${input.projectId}" doesn't exist anymore. Call list_projects.`,
      );
    }
    if (renamed === "forbidden") {
      throw new AgentToolError(
        "forbidden",
        `your role (${access.role}) can't edit project "${input.projectId}". Ask an owner or admin for access.`,
      );
    }
    return { text: toToon({ projectId: access.projectId, name }) };
  },
});

export const deleteProjectTool = defineTool({
  name: "delete_project",
  access: "destructive",
  openWorld: false,
  cost: DEFAULT_CALL_COST,
  title: "Delete project",
  description:
    "Deletes a project with all its pages, layers and uploaded images. It can't be undone. Only owners and admins of the project's organization can do it. Pass the project's exact name (from get_project or list_projects) as confirmName.",
  input: {
    projectId: projectIdSchema,
    confirmName: nameSchema.describe(
      "The project's current name, exactly as get_project returns it",
    ),
  },
  run: async (ctx, input) => {
    const access = await requireProjectAccess(ctx, input.projectId, "view");
    if (!canDeleteProjectsByAgent(access.role)) {
      throw new AgentToolError(
        "forbidden",
        `your role (${access.role}) can't delete project "${input.projectId}". Only owners and admins can.`,
      );
    }
    if (input.confirmName !== access.projectName.trim()) {
      throw new AgentToolError(
        "invalid_input",
        `confirmName "${input.confirmName}" doesn't match the project's name. Call get_project and pass its exact name.`,
      );
    }
    const deleted = await deleteProjectWithDocuments(access.projectId);
    if (!deleted) {
      throw new AgentToolError(
        "not_found",
        `project "${input.projectId}" doesn't exist anymore. Call list_projects.`,
      );
    }
    return {
      text: toToon({
        deleted: true,
        projectId: access.projectId,
        name: access.projectName,
      }),
    };
  },
});
