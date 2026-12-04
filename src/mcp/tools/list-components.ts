import {
  toComponentListing,
  type ComponentListing,
  type DocumentState,
} from "@/editor/agent";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { defineTool } from "../define-tool";
import { toToon } from "../encode";
import { requireProject } from "../project-context";
import { projectIdSchema, querySchema } from "../schemas";

const MAX_COMPONENT_ROWS = 200;
const MAX_SLOT_ROWS = 600;

export const COMPONENT_LISTING_HELP = [
  "components: id, name, pageId, page, set (its component set id, or null), variant (property=value), status (active, or deleted with instances still pointing at it) and instances (how many instances use it).",
  "sets: id, name, pageId, page, properties (name: values (default)), variants and instances.",
  "slots: what an instance can override, one row per layer inside a component: component, path, layer (names from the root), kind and props.",
  'Insert one with apply_operations insert_instance; override a slot with update on "<instanceId>><path>".',
  `At most ${MAX_COMPONENT_ROWS} components, ${MAX_COMPONENT_ROWS} sets and ${MAX_SLOT_ROWS} slots; when truncated is true, the hint says how to read the rest.`,
].join(" ");

export function componentListingOf(
  doc: DocumentState,
  query: string | null,
): ComponentListing & { readonly hint: string | null } {
  const listing = toComponentListing(doc, query, {
    maxRows: MAX_COMPONENT_ROWS,
    maxSlots: MAX_SLOT_ROWS,
  });
  return {
    ...listing,
    hint: listing.truncated
      ? "Some components, sets or slots were left out to keep the response small. Call list_components with a query to narrow it."
      : null,
  };
}

export const listComponentsTool = defineTool({
  name: "list_components",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "List components",
  description: [
    "Lists the project's components and component sets in TOON, with the layers each instance can override.",
    COMPONENT_LISTING_HELP,
  ].join(" "),
  input: {
    projectId: projectIdSchema,
    query: querySchema.describe(
      "Part of the component or set name, or null for all",
    ),
  },
  run: async (ctx, input) => {
    const project = await requireProject(ctx, input.projectId);
    return {
      text: toToon({
        rev: project.rev,
        ...componentListingOf(project.doc, input.query),
      }),
    };
  },
});
