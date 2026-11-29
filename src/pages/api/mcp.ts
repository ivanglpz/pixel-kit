import type { NextApiRequest, NextApiResponse } from "next";
import { withAccessToken } from "@/db/middleware/accessToken";
import { handleMcpRequest, mcpCallCost } from "@/mcp/http";

export const config = {
  api: { bodyParser: { sizeLimit: "4mb" } },
  maxDuration: 60,
};

const handleAgentRequest = withAccessToken(
  (req) => mcpCallCost(req.body),
  (req, res, context) => handleMcpRequest(context, req, res, req.body),
);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed. Use POST." },
      id: null,
    });
  }
  return handleAgentRequest(req, res);
}
