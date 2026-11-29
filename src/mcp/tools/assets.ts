import { searchOrganizationAssets } from "@/db/assets";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { defineTool } from "../define-tool";
import { toToon } from "../encode";
import { requireProjectAccess } from "../project-context";
import {
  DEFAULT_LIST_LIMIT,
  limitSchema,
  MAX_LIST_LIMIT,
  projectIdSchema,
  querySchema,
} from "../schemas";

export const listAssetsTool = defineTool({
  name: "list_assets",
  access: "read",
  cost: DEFAULT_CALL_COST,
  title: "List image assets",
  description:
    "Lists the images already uploaded to the project's organization (assetId, name, width, height), newest first. Only these images can be placed in a design.",
  input: {
    projectId: projectIdSchema,
    query: querySchema.describe("Part of the image name, or null for all"),
    limit: limitSchema(MAX_LIST_LIMIT, DEFAULT_LIST_LIMIT),
  },
  run: async (ctx, input) => {
    const access = await requireProjectAccess(ctx, input.projectId, "view");
    const assets = await searchOrganizationAssets(
      access.organizationId,
      input.query,
      input.limit,
    );
    return { text: toToon({ assets }) };
  },
});
