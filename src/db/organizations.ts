import { Organization } from "@/db/schemas/organizations";
import type { OrganizationSummary } from "@/services/organizations";
import { Types } from "mongoose";

export async function createOrganization(
  userId: string,
  name: string,
): Promise<OrganizationSummary> {
  const organization = await Organization.create({
    name,
    members: [{ user: new Types.ObjectId(userId), role: "owner" }],
  });
  return { _id: String(organization._id), name, role: "owner" };
}
