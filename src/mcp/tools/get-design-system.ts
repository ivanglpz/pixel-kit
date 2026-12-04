import { toVariableListing } from "@/editor/agent";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { defineTool } from "../define-tool";
import { toToon } from "../encode";
import { requireProject } from "../project-context";
import { projectIdSchema } from "../schemas";
import { COMPONENT_LISTING_HELP, componentListingOf } from "./list-components";

export const getDesignSystemTool = defineTool({
  name: "get_design_system",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "Get design system",
  description: [
    "Returns in one call what a project can reuse: the organization's variables and the project's components, in TOON.",
    "componentsPageId is the page that holds the components, or null when the project has none yet (create it with create_page role components, or let make_component create it).",
    "collections, modes and variables are the same as list_variables.",
    COMPONENT_LISTING_HELP,
    "It shows what a redesign can reuse instead of drawing new layers.",
  ].join(" "),
  input: {
    projectId: projectIdSchema,
  },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    return {
      text: toToon({
        rev: project.rev,
        ...toVariableListing(project.doc.variables, {
          query: null,
          type: null,
        }),
        ...componentListingOf(project.doc, null),
      }),
    };
  },
});
