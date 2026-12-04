import { registerClient } from "@/db/mcpOAuth";
import { answerPreflight, applyNoStore, applyOAuthCors } from "@/db/oauthHttp";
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
  try {
    const outcome = await registerClient(req.body);
    if (outcome.kind === "invalid") {
      return res.status(400).json({
        error: "invalid_redirect_uri",
        error_description: outcome.description,
      });
    }
    return res.status(201).json({
      client_id: outcome.client.clientId,
      client_name: outcome.client.name,
      redirect_uris: outcome.client.redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      client_id_issued_at: Math.floor(Date.now() / 1000),
    });
  } catch (error) {
    console.error("OAuth client registration failed:", error);
    return res.status(500).json({ error: "server_error" });
  }
}
