import { Organization } from "@/db/schemas/organizations";
import { normalizeRole } from "@/utils/organizationPermissions";
import type { OrganizationSummary } from "@/utils/organizations";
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

export function renameOwnedOrganization(
  organizationId: string,
  ownerId: string,
  name: string,
) {
  return Organization.findOneAndUpdate(
    { _id: organizationId, owner: ownerId },
    { name },
    { new: true },
  );
}

interface StoredMemberOrganization {
  readonly _id: Types.ObjectId;
  readonly name: string;
  readonly members: readonly {
    readonly user: Types.ObjectId;
    readonly role: string;
  }[];
}

export async function listUserOrganizations(
  userId: string,
): Promise<readonly OrganizationSummary[]> {
  if (!Types.ObjectId.isValid(userId)) return [];
  const organizations = await Organization.find({
    "members.user": new Types.ObjectId(userId),
  })
    .select("name members")
    .lean<StoredMemberOrganization[]>();
  return organizations.flatMap((organization) => {
    const member = organization.members.find(
      (candidate) => candidate.user.toString() === userId,
    );
    return member === undefined
      ? []
      : [
          {
            _id: organization._id.toString(),
            name: organization.name,
            role: normalizeRole(member.role),
          },
        ];
  });
}
