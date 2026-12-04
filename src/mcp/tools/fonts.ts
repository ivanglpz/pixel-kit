import { z } from "zod";
import { FONT_CATEGORIES, searchFonts } from "@/editor/agent";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { defineTool } from "../define-tool";
import { toToon } from "../encode";
import { DEFAULT_LIST_LIMIT, limitSchema } from "../schemas";

const MAX_FONT_QUERY_LENGTH = 100;
const MAX_FONT_LIMIT = 60;

export const searchFontsTool = defineTool({
  name: "search_fonts",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: false,
  cost: DEFAULT_CALL_COST,
  title: "Search fonts",
  description:
    "Searches the font catalog by family name or category, e.g. inter, round or pixel. Returns family, category and the weights it has. TEXT fontFamily must be one of these families; pass query null to list a whole category.",
  input: {
    query: z
      .string()
      .trim()
      .min(1)
      .max(MAX_FONT_QUERY_LENGTH)
      .nullable()
      .default(null)
      .describe("Family or category to look for, or null to list"),
    category: z
      .enum(FONT_CATEGORIES)
      .nullable()
      .default(null)
      .describe("Only this category, or null for all"),
    limit: limitSchema(MAX_FONT_LIMIT, DEFAULT_LIST_LIMIT),
  },
  run: (_ctx, input) => {
    const fonts = searchFonts(input).map((entry) => ({
      family: entry.family,
      category: entry.category,
      weights: entry.weights,
    }));
    return Promise.resolve({ text: toToon({ fonts }) });
  },
});
