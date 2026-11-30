import { createToken } from "@/db/accessTokens";
import { withAuth } from "@/db/middleware/auth";
import {
  validateTokenName,
  type CreatedAccessToken,
} from "@/domain/access-tokens";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { data: CreatedAccessToken }
  | { error: string; limit: number }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name } = sanitizeInput(req.body ?? {});
  if (typeof name !== "string") {
    return res.status(400).json({ error: "Invalid or missing name" });
  }
  const nameError = validateTokenName(name);
  if (nameError !== null) {
    return res.status(400).json({ error: nameError });
  }

  try {
    const result = await createToken(req.userId, name);
    if (result.kind === "limit-reached") {
      return res
        .status(409)
        .json({ error: "Token limit reached", limit: result.limit });
    }
    res.setHeader("Cache-Control", "no-store");
    return res.status(201).json({ data: result.token });
  } catch (error) {
    console.error("Error while creating an access token:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
