import { revokeConnection } from "@/db/mcpOAuth";
import { withAuth } from "@/db/middleware/auth";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { data: { connectionId: string } } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const { connectionId } = sanitizeInput(req.body ?? {});
  if (typeof connectionId !== "string") {
    return res.status(400).json({ error: "Invalid or missing connectionId" });
  }
  try {
    const revoked = await revokeConnection(
      req.userId,
      connectionId,
      new Date(),
    );
    if (!revoked)
      return res.status(404).json({ error: "Connection not found" });
    return res.status(200).json({ data: { connectionId } });
  } catch (error) {
    console.error("Error while revoking an MCP connection:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
