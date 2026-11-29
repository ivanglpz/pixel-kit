import { rejectInvitation } from "@/db/invitations";
import { withAuth } from "@/db/middleware/auth";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { data: { invitationId: string } }
  | { error: string; reason: "invitation-invalid" }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { invitationId } = sanitizeInput(req.body ?? {});
  if (typeof invitationId !== "string") {
    return res.status(400).json({ error: "Invalid or missing invitationId" });
  }

  try {
    const result = await rejectInvitation(req.userId, invitationId, new Date());
    switch (result.kind) {
      case "rejected":
        return res.status(200).json({ data: { invitationId } });
      case "not-found":
        return res.status(404).json({ error: "Invitation not found" });
      case "forbidden":
        return res.status(403).json({ error: "Not authorized" });
      case "invalid":
        return res.status(410).json({
          error: "The invitation is no longer pending",
          reason: "invitation-invalid",
        });
    }
  } catch (error) {
    console.error("Error rejecting invitation:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
