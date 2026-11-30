import { withAuth } from "@/db/middleware/auth";
import { listUserOrganizations } from "@/db/organizations";
import type { OrganizationSummary } from "@/domain/organizations";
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
    const summaries = await listUserOrganizations(req.userId);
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
