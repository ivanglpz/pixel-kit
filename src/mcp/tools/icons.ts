import { z } from "zod";
import { loadAgentIconIndex, searchAgentIcons } from "@/editor/agent";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { AgentToolError, defineTool } from "../define-tool";
import { toToon } from "../encode";
import {
  DEFAULT_LIST_LIMIT,
  idSchema,
  limitSchema,
  MAX_LIST_LIMIT,
} from "../schemas";

const MAX_ICON_QUERY_LENGTH = 100;

export const searchIconsTool = defineTool({
  name: "search_icons",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: false,
  cost: DEFAULT_CALL_COST,
  title: "Search icons",
  description:
    "Searches the icon catalogs (Lucide, Tabler, Phosphor, Material Design and more) by name, e.g. arrow-right or user. Returns catalogId, name and variants.",
  input: {
    query: z.string().trim().min(1).max(MAX_ICON_QUERY_LENGTH),
    catalogId: idSchema
      .nullable()
      .default(null)
      .describe("Search one catalog, e.g. lucide, or null for all"),
    limit: limitSchema(MAX_LIST_LIMIT, DEFAULT_LIST_LIMIT),
  },
  run: async (_ctx, input) => {
    const index = await loadAgentIconIndex();
    if (index === null) {
      throw new AgentToolError(
        "internal",
        "the icon index couldn't be loaded. Try again in a moment.",
      );
    }
    const result = searchAgentIcons(index, input);
    if (result.kind === "unknown-catalog") {
      const known = result.catalogs.map((catalog) => catalog.catalogId);
      throw new AgentToolError(
        "not_found",
        `catalog "${input.catalogId}" doesn't exist. Use one of: ${known.join(", ")}, or null.`,
      );
    }
    return { text: toToon({ icons: result.icons }) };
  },
});
