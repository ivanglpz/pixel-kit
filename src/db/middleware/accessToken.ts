import type { NextApiRequest, NextApiResponse } from "next";
import {
  MCP_RATE_LIMIT,
  SCREENSHOT_CALL_COST,
  type RequestCost,
} from "@/utils/rateLimit";
import { readBearerToken } from "../accessTokenCodec";
import { verifyToken, type AgentContext } from "../accessTokens";
import { getDatabase } from "../ports/database";
import { captureServerEvent } from "@/analytics/server";
import { readClientIp } from "@/analytics/client-ip";
import { buildWwwAuthenticate } from "@/domain/mcp-oauth";
import { requestOrigin } from "@/domain/oauth";
import {
  DISCOVERY_CONTEXT,
  isPublicMcpBody,
  toolAuthChallengeBody,
} from "@/mcp/auth-challenge";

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
  const origin = requestOrigin(req.headers);
  res.setHeader(
    "WWW-Authenticate",
    origin === null ? 'Bearer realm="pixel-kit"' : buildWwwAuthenticate(origin),
  );
  const challengeBody =
    origin === null ? null : toolAuthChallengeBody(origin, req.body);
  if (challengeBody !== null) return res.status(401).json(challengeBody);
  sendJsonRpcError(
    req,
    res,
    401,
    "unauthorized: missing, expired, revoked or unknown access token. Connect through OAuth or create a token in pixel-kit Settings → Access tokens.",
  );
}

function challengeMissingToken(req: NextApiRequest, res: NextApiResponse) {
  const origin = requestOrigin(req.headers);
  const challengeBody =
    origin === null ? null : toolAuthChallengeBody(origin, req.body);
  if (challengeBody !== null) return res.status(200).json(challengeBody);
  return rejectUnauthorized(req, res);
}

type CallCost = (req: NextApiRequest) => RequestCost;

const BATCH_TOO_LARGE_MESSAGE = `batch_too_large: a request can cost at most ${MCP_RATE_LIMIT.limit} (a screenshot costs ${SCREENSHOT_CALL_COST}). Split the batch.`;

export function withAccessToken(costOf: CallCost, handler: AgentHandler) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const token = readBearerToken(req.headers.authorization);
    if (token === null && isPublicMcpBody(req.body)) {
      return handler(req, res, DISCOVERY_CONTEXT);
    }
    if (token === null) return challengeMissingToken(req, res);
    const cost = costOf(req);
    if (cost.kind === "too-expensive") {
      return sendJsonRpcError(req, res, 400, BATCH_TOO_LARGE_MESSAGE);
    }
    try {
      await getDatabase();
      const result = await verifyToken(token, new Date(), cost.cost);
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
      const context: AgentContext = {
        ...result.identity,
        clientIp: readClientIp(req.headers),
      };
      const connected = result.isFirstUse
        ? captureServerEvent("mcp_connected", context.userId, context.clientIp)
        : Promise.resolve();
      await Promise.all([handler(req, res, context), connected]);
      return;
    } catch (error) {
      console.error("Access token middleware error:", error);
      if (res.headersSent) return;
      return sendJsonRpcError(req, res, 500, "internal: try again.");
    }
  };
}
