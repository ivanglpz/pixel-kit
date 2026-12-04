import { applyOAuthCors, answerPreflight } from "@/db/oauthHttp";
import { buildAuthorizationServerMetadata } from "@/domain/mcp-oauth";
import { requestOrigin } from "@/domain/oauth";
import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (answerPreflight(req, res)) return;
  applyOAuthCors(res);
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, OPTIONS");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const origin = requestOrigin(req.headers);
  if (origin === null) return res.status(400).json({ error: "Missing host" });
  res.setHeader("Cache-Control", "public, max-age=300");
  return res.status(200).json(buildAuthorizationServerMetadata(origin));
}
