import { withAuth } from "@/db/middleware/auth";
import type { IOrganizationMember } from "@/db/schemas/organizations";
import { Organization } from "@/db/schemas/organizations";
import type { IOrganization } from "@/db/schemas/types";
import type { NextApiRequest, NextApiResponse } from "next";

type OrganizationSummary = Pick<IOrganization, "_id" | "name"> & {
  role: string;
};

type ResponseData =
  | { message: string; data: OrganizationSummary[] }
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
              role: member.role,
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
