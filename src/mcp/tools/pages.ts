import { z } from "zod";
import { PAGE_ROLES, readPageRole, type PageRole } from "@/editor/agent";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { NO_RESOURCES, runAgentEdit } from "../agent-edit";
import { AgentToolError, defineTool } from "../define-tool";
import { gateDeletion, previewText } from "../delete-gate";
import { toToon } from "../encode";
import {
  requirePage,
  requireProject,
  requireProjectAccess,
} from "../project-context";
import {
  colorSchema,
  confirmSchema,
  expectedRevSchema,
  indexSchema,
  nameSchema,
  pageIdSchema,
  projectIdSchema,
  variableModeSchema,
} from "../schemas";

const NEW_PAGE_REF = "page";
const CANVAS_ROLE: PageRole = "canvas";

const PAGE_SHAPE = {
  projectId: projectIdSchema,
  name: nameSchema.describe("Page name"),
  color: colorSchema
    .nullable()
    .default(null)
    .describe("Canvas background color, or null for the default"),
  index: indexSchema.describe("Position among the pages, or null for last"),
  expectedRev: expectedRevSchema,
  role: z
    .enum(PAGE_ROLES)
    .default(CANVAS_ROLE)
    .describe(
      "canvas for designs, or components for the page that holds the project's components (one per project)",
    ),
};

export const createPageTool = defineTool({
  name: "create_page",
  access: "write",
  openWorld: false,
  idempotent: false,
  returnsUserContent: false,
  cost: DEFAULT_CALL_COST,
  title: "Create page",
  description:
    "Adds an empty page to a project and returns its pageId and the new rev. It is filled with apply_operations. The page the user has open doesn't change.",
  input: PAGE_SHAPE,
  run: async (ctx, input) => {
    const access = await requireProjectAccess(ctx, input.projectId, "edit");
    const outcome = await runAgentEdit({
      tool: "create_page",
      access,
      pageId: null,
      operations: [
        {
          kind: "create_page",
          ref: NEW_PAGE_REF,
          name: input.name,
          color: input.color,
          index: input.index,
          role: readPageRole(input.role),
        },
      ],
      resources: NO_RESOURCES,
      expectedRev: input.expectedRev,
    });
    return {
      text: toToon({
        pageId: outcome.created[NEW_PAGE_REF],
        rev: outcome.rev,
      }),
    };
  },
});

export const updatePageTool = defineTool({
  name: "update_page",
  access: "write",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Update page",
  description:
    "Renames a page, changes its canvas color, moves it among the pages or switches the variable mode its layers use (Light, Dark…). Pass null for what stays the same.",
  input: {
    projectId: projectIdSchema,
    pageId: pageIdSchema,
    name: nameSchema.nullable().default(null).describe("New name, or null"),
    color: colorSchema.nullable().default(null),
    index: indexSchema.describe("New position among the pages, or null"),
    variableMode: variableModeSchema,
    expectedRev: expectedRevSchema,
  },
  run: async (ctx, input) => {
    if (
      input.name === null &&
      input.color === null &&
      input.index === null &&
      input.variableMode === null
    ) {
      throw new AgentToolError(
        "invalid_input",
        "nothing to change. Pass name, color, index or variableMode.",
      );
    }
    const access = await requireProjectAccess(ctx, input.projectId, "edit");
    const outcome = await runAgentEdit({
      tool: "update_page",
      access,
      pageId: null,
      operations: [
        {
          kind: "update_page",
          page: input.pageId,
          name: input.name,
          color: input.color,
          index: input.index,
          variableMode: input.variableMode,
        },
      ],
      resources: NO_RESOURCES,
      expectedRev: input.expectedRev,
    });
    return { text: toToon({ pageId: input.pageId, rev: outcome.rev }) };
  },
});

export const deletePageTool = defineTool({
  name: "delete_page",
  access: "destructive",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Delete page",
  description:
    "Deletes a page and every layer on it. A project always keeps at least one page. The first call deletes nothing and returns a preview with a confirm code; deleting needs a second call with that code.",
  input: {
    projectId: projectIdSchema,
    pageId: pageIdSchema,
    expectedRev: expectedRevSchema,
    confirm: confirmSchema,
  },
  run: async (ctx, input) => {
    const access = await requireProjectAccess(ctx, input.projectId, "edit");
    const project = await requireProject(ctx, input.projectId);
    const page = requirePage(project, input.pageId);
    const gate = gateDeletion({
      ctx,
      tool: "delete_page",
      targetId: input.pageId,
      state: `${project.rev}:${page.name}`,
      confirm: input.confirm,
    });
    if (gate.kind === "preview") {
      return {
        text: previewText("delete_page", gate.code, {
          page: {
            id: page.id,
            name: page.name,
            layers: Object.keys(page.nodes).length,
          },
          rev: project.rev,
        }),
      };
    }
    const outcome = await runAgentEdit({
      tool: "delete_page",
      access,
      pageId: null,
      operations: [{ kind: "delete_page", page: input.pageId }],
      resources: NO_RESOURCES,
      expectedRev: input.expectedRev,
    });
    return { text: toToon({ rev: outcome.rev }) };
  },
});
