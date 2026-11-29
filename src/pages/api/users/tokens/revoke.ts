import { revokeToken } from "@/db/accessTokens";
import { withAuth } from "@/db/middleware/auth";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { data: { tokenId: string } } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { tokenId } = sanitizeInput(req.body ?? {});
  if (typeof tokenId !== "string") {
    return res.status(400).json({ error: "Invalid or missing tokenId" });
  }

  try {
    const isRevoked = await revokeToken(req.userId, tokenId);
    if (!isRevoked) {
      return res.status(404).json({ error: "Token not found" });
    }
    return res.status(200).json({ data: { tokenId } });
  } catch (error) {
    console.error("Error while revoking an access token:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
