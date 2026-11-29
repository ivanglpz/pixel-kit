import { listOrganizationProjects } from "@/db/agentProjects";
import { defineTool } from "../define-tool";
import { toToon } from "../encode";
import { requireOrganization, requireProject } from "../project-context";
import {
  DEFAULT_LIST_LIMIT,
  idSchema,
  limitSchema,
  MAX_LIST_LIMIT,
  organizationIdSchema,
  projectIdSchema,
  querySchema,
} from "../schemas";

export const listProjectsTool = defineTool({
  name: "list_projects",
  access: "read",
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
