import { withAuth } from "@/db/middleware/auth";
import type { IOrganizationMember } from "@/db/schemas/organizations";
import { Organization } from "@/db/schemas/organizations";
import { normalizeRole } from "@/utils/organizationPermissions";
import type { OrganizationSummary } from "@/utils/organizations";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; data: readonly OrganizationSummary[] }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const organizations = await Organization.find({
      "members.user": req.userId,
    }).lean();
    const summaries = organizations.flatMap((organization) => {
      const member = organization.members.find(
        (candidate: IOrganizationMember) =>
          candidate.user.toString() === req.userId,
      );
      return member
        ? [
            {
              _id: String(organization._id),
              name: organization.name,
              role: normalizeRole(member.role),
            },
          ]
        : [];
    });
    return res.status(200).json({
      message: "Organizations fetched successfully",
      data: summaries,
    });
  } catch (error) {
    console.error("Error while fetching organizations:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
