import { withAuth } from "@/db/middleware/auth";
import { createOrganization } from "@/db/organizations";
import type { OrganizationSummary } from "@/domain/organizations";
import type { OrganizationNameInvalidReason } from "@/domain/organizations";
import { validateOrganizationName } from "@/domain/organizations";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | OrganizationSummary
  | { error: string; reason: OrganizationNameInvalidReason }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name } = sanitizeInput(req.body ?? {});
  const validation = validateOrganizationName(name);
  if (validation.kind === "invalid") {
    return res
      .status(400)
      .json({ error: "Invalid organization name", reason: validation.reason });
  }

  try {
    const organization = await createOrganization(req.userId, validation.name);
    return res.status(201).json(organization);
  } catch (error) {
    console.error("Error while creating organization:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
