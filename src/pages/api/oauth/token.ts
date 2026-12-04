import { exchangeToken } from "@/db/mcpOAuth";
import {
  answerPreflight,
  applyNoStore,
  applyOAuthCors,
  readFormFields,
} from "@/db/oauthHttp";
import type { NextApiRequest, NextApiResponse } from "next";

export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };

const BAD_REQUEST = 400;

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
  try {
    const outcome = await exchangeToken(readFormFields(req.body), new Date());
    if (outcome.kind === "error") {
      return res.status(BAD_REQUEST).json({
        error: outcome.error,
        error_description: outcome.description,
      });
    }
    return res.status(200).json(outcome.body);
  } catch (error) {
    console.error("OAuth token request failed:", error);
    return res.status(500).json({ error: "server_error" });
  }
}
