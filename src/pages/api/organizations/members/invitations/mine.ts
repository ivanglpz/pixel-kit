import { listMyInvitations } from "@/db/invitations";
import { withAuth } from "@/db/middleware/auth";
import type { PendingInvitation } from "@/domain/invitations";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { data: readonly PendingInvitation[] } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const invitations = await listMyInvitations(req.userId, new Date());
    return res.status(200).json({ data: invitations });
  } catch (error) {
    console.error("Error listing my invitations:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
