import type { NextApiRequest, NextApiResponse } from "next";
import { agentActivityReply } from "./agentActivityRequest";
import { withAuth } from "./middleware/auth";

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse,
) {
  const reply = await agentActivityReply(
    req.method,
    req.query.cursor,
    req.userId,
  );
  return res.status(reply.status).json(reply.body);
}

export const agentActivityRoute = withAuth(handler);
