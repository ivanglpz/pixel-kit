import { withAuth } from "@/db/middleware/auth";
import { decideAuthorization } from "@/db/oauthDecision";
import { applyNoStore } from "@/db/oauthHttp";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { data: { redirectTo: string } } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  applyNoStore(res);
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const result = await decideAuthorization(req.userId, req.headers, req.body);
    if (result.status === 200) {
      return res.status(200).json({ data: { redirectTo: result.redirectTo } });
    }
    return res.status(result.status).json({ error: result.error });
  } catch (error) {
    console.error("OAuth authorization decision failed:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
