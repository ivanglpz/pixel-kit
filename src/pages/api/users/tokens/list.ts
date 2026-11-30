import { listTokens } from "@/db/accessTokens";
import { withAuth } from "@/db/middleware/auth";
import type { AccessTokenSummary } from "@/domain/access-tokens";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { data: readonly AccessTokenSummary[] } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    return res.status(200).json({ data: await listTokens(req.userId) });
  } catch (error) {
    console.error("Error while listing access tokens:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
