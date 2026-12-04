import { listUserOrganizations } from "@/db/organizations";
import { DEFAULT_CALL_COST } from "@/utils/rateLimit";
import { defineTool } from "../define-tool";
import { isOrganizationAllowed } from "../project-context";
import { toToon } from "../encode";

export const listOrganizationsTool = defineTool({
  name: "list_organizations",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "List organizations",
  description:
    "Lists the organizations you belong to, with your role in each. Its organizationId feeds list_projects.",
  input: {},
  run: async (ctx) => {
    const organizations = await listUserOrganizations(ctx.userId);
    return {
      text: toToon({
        organizations: organizations
          .filter((organization) =>
            isOrganizationAllowed(ctx, organization._id),
          )
          .map((organization) => ({
            id: organization._id,
            name: organization.name,
            role: organization.role,
          })),
      }),
    };
  },
});
