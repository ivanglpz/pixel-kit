import jwt, { JsonWebTokenError } from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";
import { getDatabase } from "../ports/database";
import { SESSION_COOKIE } from "@/domain/oauth";
import { jwtSecret } from "@/config/env";

type NextHandler<T> = (
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<T>,
) => Promise<void>;
interface AuthErrorBody {
  error: string;
}
type Response = {
  email: string;
  fullName: string;
  userId: string;
};
export function readSessionUserId(req: NextApiRequest): string | null {
  return readSessionUserIdFromCookies(req.cookies);
}

export function readSessionUserIdFromCookies(
  cookies: Readonly<Partial<Record<string, string>>>,
): string | null {
  const token = cookies[SESSION_COOKIE];
  if (typeof token !== "string" || token === "") return null;
  try {
    const decoded = jwt.verify(token, jwtSecret());
    if (typeof decoded !== "object" || typeof decoded.userId !== "string") {
      return null;
    }
    return decoded.userId;
  } catch (error) {
    if (error instanceof JsonWebTokenError) return null;
    throw error;
  }
}

export function withAuth<T>(handler: NextHandler<T>) {
  return async (
    req: NextApiRequest,
    res: NextApiResponse<T | AuthErrorBody>,
  ) => {
    try {
      const token = req.headers.authorization;
      if (!token) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const decoded = jwt.verify(token, jwtSecret()) as Response;

      await getDatabase();

      return handler(Object.assign(req, { userId: decoded.userId }), res);
    } catch (error) {
      if (error instanceof JsonWebTokenError) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      console.error("Middleware error:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  };
}
