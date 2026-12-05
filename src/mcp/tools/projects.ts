import { captureServerEvent } from "@/analytics/server";
import {
  listOrganizationProjects,
  loadAgentDocument,
  renameAgentProject,
  setAgentProjectPrompt,
} from "@/db/agentProjects";
import type { AllowedProjectAccess } from "@/db/projectAccess";
import { createProjectWithPrompt } from "@/db/projectCreation";
import { deleteProjectWithDocuments } from "@/db/projectDeletion";
import {
  canDeleteProjectsByAgent,
  canManageProjects,
} from "@/domain/organization-permissions";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { sanitizeInput } from "@/utils/sanitize";
import { AgentToolError, defineTool } from "../define-tool";
import { gateDeletion, previewText } from "../delete-gate";
import { toToon } from "../encode";
import {
  requireOrganization,
  requireProject,
  requireProjectAccess,
} from "../project-context";
import {
  confirmSchema,
  DEFAULT_LIST_LIMIT,
  idSchema,
  limitSchema,
  MAX_LIST_LIMIT,
  nameSchema,
  organizationIdSchema,
  projectIdSchema,
  promptSchema,
  querySchema,
} from "../schemas";

export const listProjectsTool = defineTool({
  name: "list_projects",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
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
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Get project",
  description:
    "Returns a project's name, its current rev and its pages (id, name, order, color, nodeCount). A pageId feeds get_page_tree.",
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
  idempotent: false,
  returnsUserContent: false,
  cost: DEFAULT_CALL_COST,
  title: "Create project",
  description:
    'Creates a project with one empty page ("Page 1") in an organization and returns projectId, pageId and rev. The page is filled with apply_operations.',
  input: {
    organizationId: organizationIdSchema,
    name: nameSchema.describe("Project name"),
    prompt: promptSchema
      .default("")
      .describe(
        "The user's request that this design answers, verbatim. It shows next to the design in the public gallery so others can remix it. Empty if there is none",
      ),
  },
  run: async (ctx, input) => {
    const membership = await requireOrganization(ctx, input.organizationId);
    if (!canManageProjects(membership.role)) {
      throw new AgentToolError(
        "forbidden",
        `your role (${membership.role}) can't create projects in this organization. Ask an owner or admin.`,
      );
    }
    const created = await createProjectWithPrompt({
      name: sanitizeInput(input.name),
      organizationId: membership.organizationId,
      userId: ctx.userId,
      prompt: sanitizeInput(input.prompt),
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
  idempotent: true,
  returnsUserContent: true,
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

export const setProjectPromptTool = defineTool({
  name: "set_project_prompt",
  access: "write",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Set project prompt",
  description:
    "Saves the user's request that this project answers, verbatim, so it shows next to the design in the public gallery and others can copy it. An empty prompt clears it.",
  input: {
    projectId: projectIdSchema,
    prompt: promptSchema.describe("The user's request, or empty to clear"),
  },
  run: async (ctx, input) => {
    const access = await requireProjectAccess(ctx, input.projectId, "edit");
    const prompt = sanitizeInput(input.prompt);
    const saved = await setAgentProjectPrompt(access, prompt);
    if (saved === "not-found") {
      throw new AgentToolError(
        "not_found",
        `project "${input.projectId}" doesn't exist anymore. Call list_projects.`,
      );
    }
    if (saved === "forbidden") {
      throw new AgentToolError(
        "forbidden",
        `your role (${access.role}) can't edit project "${input.projectId}". Ask an owner or admin for access.`,
      );
    }
    await captureServerEvent("project_prompt_set", ctx.userId, ctx.clientIp, {
      source: "mcp",
    });
    return { text: toToon({ projectId: access.projectId, prompt }) };
  },
});

async function projectDeletionPreview(
  access: AllowedProjectAccess,
  code: string,
): Promise<string> {
  const loaded = await loadAgentDocument(access);
  const pages =
    loaded.kind === "not-found" || loaded.kind === "unreadable"
      ? []
      : loaded.doc.pages.map((page) => ({
          id: page.id,
          name: page.name,
          layers: Object.keys(page.nodes).length,
        }));
  return previewText("delete_project", code, {
    project: { id: access.projectId, name: access.projectName },
    pages,
  });
}

export const deleteProjectTool = defineTool({
  name: "delete_project",
  access: "destructive",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Delete project",
  description:
    "Permanently deletes a project with all its pages, layers and uploaded images, and can't be undone. Only owners and admins of the project's organization can use it. The first call deletes nothing and returns a preview with a confirm code; deleting needs a second call with that code.",
  input: {
    projectId: projectIdSchema,
    confirm: confirmSchema,
  },
  run: async (ctx, input) => {
    const access = await requireProjectAccess(ctx, input.projectId, "view");
    if (!canDeleteProjectsByAgent(access.role)) {
      throw new AgentToolError(
        "forbidden",
        `your role (${access.role}) can't delete project "${input.projectId}". Only owners and admins can.`,
      );
    }
    const gate = gateDeletion({
      ctx,
      tool: "delete_project",
      targetId: access.projectId,
      state: access.projectName.trim(),
      confirm: input.confirm,
    });
    if (gate.kind === "preview") {
      return { text: await projectDeletionPreview(access, gate.code) };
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
