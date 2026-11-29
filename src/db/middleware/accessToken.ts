import type { NextApiRequest, NextApiResponse } from "next";
import { readBearerToken } from "../accessTokenCodec";
import { verifyToken, type AgentContext } from "../accessTokens";
import { DB_CONNECT } from "../mongodb";

type AgentHandler = (
  req: NextApiRequest,
  res: NextApiResponse,
  context: AgentContext,
) => Promise<void>;

const JSON_RPC_SERVER_ERROR = -32000;

function readRequestId(body: unknown): string | number | null {
  if (typeof body !== "object" || body === null || !("id" in body)) return null;
  const { id } = body;
  return typeof id === "string" || typeof id === "number" ? id : null;
}

function sendJsonRpcError(
  req: NextApiRequest,
  res: NextApiResponse,
  status: number,
  message: string,
) {
  res.status(status).json({
    jsonrpc: "2.0",
    error: { code: JSON_RPC_SERVER_ERROR, message },
    id: readRequestId(req.body),
  });
}

function rejectUnauthorized(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("WWW-Authenticate", 'Bearer realm="pixel-kit"');
  sendJsonRpcError(
    req,
    res,
    401,
    "unauthorized: missing, revoked or unknown access token. Create one in pixel-kit Settings → Access tokens.",
  );
}

export function withAccessToken(handler: AgentHandler) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const token = readBearerToken(req.headers.authorization);
    if (token === null) return rejectUnauthorized(req, res);
    try {
      await DB_CONNECT();
      const result = await verifyToken(token, new Date());
      if (result.kind === "invalid") return rejectUnauthorized(req, res);
      if (result.kind === "rate-limited") {
        res.setHeader("Retry-After", String(result.retryAfterSeconds));
        return sendJsonRpcError(
          req,
          res,
          429,
          `rate_limited: retry in ${result.retryAfterSeconds}s.`,
        );
      }
      return await handler(req, res, result.context);
    } catch (error) {
      console.error("Access token middleware error:", error);
      if (res.headersSent) return;
      return sendJsonRpcError(req, res, 500, "internal: try again.");
    }
  };
}
