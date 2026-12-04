import type { NextApiRequest, NextApiResponse } from "next";

const CORS_MAX_AGE_SECONDS = "86400";

export function applyOAuthCors(res: NextApiResponse): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, MCP-Protocol-Version",
  );
  res.setHeader("Access-Control-Max-Age", CORS_MAX_AGE_SECONDS);
}

export function applyNoStore(res: NextApiResponse): void {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
}

export function answerPreflight(
  req: NextApiRequest,
  res: NextApiResponse,
): boolean {
  if (req.method !== "OPTIONS") return false;
  applyOAuthCors(res);
  res.status(204).end();
  return true;
}

export function readFormFields(
  body: unknown,
): Readonly<Record<string, string | undefined>> {
  if (typeof body !== "object" || body === null) return {};
  return Object.fromEntries(
    Object.entries(body).flatMap(([key, value]) =>
      typeof value === "string" ? [[key, value]] : [],
    ),
  );
}
