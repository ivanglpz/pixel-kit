import { revokeOAuthToken } from "@/db/mcpOAuth";
import {
  answerPreflight,
  applyNoStore,
  applyOAuthCors,
  readFormFields,
} from "@/db/oauthHttp";
import type { NextApiRequest, NextApiResponse } from "next";

export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (answerPreflight(req, res)) return;
  applyOAuthCors(res);
  applyNoStore(res);
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ error: "invalid_request" });
  }
  const { token } = readFormFields(req.body);
  if (token === undefined) {
    return res.status(400).json({ error: "invalid_request" });
  }
  try {
    await revokeOAuthToken(token, new Date());
    return res.status(200).json({});
  } catch (error) {
    console.error("OAuth revocation failed:", error);
    return res.status(500).json({ error: "server_error" });
  }
}
