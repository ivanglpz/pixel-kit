import { listConnections } from "@/db/mcpOAuth";
import { withAuth } from "@/db/middleware/auth";
import type { ConnectionSummary } from "@/domain/mcp-oauth";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { data: readonly ConnectionSummary[] } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    return res.status(200).json({ data: await listConnections(req.userId) });
  } catch (error) {
    console.error("Error while listing MCP connections:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
