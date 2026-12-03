import type { NextApiRequest, NextApiResponse } from "next";
import { withAuth } from "./auth";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface ErrorBody {
  error: string;
}

export type AuthedRequest = NextApiRequest & { userId: string };

interface AuthedRouteOptions<Body> {
  readonly method: HttpMethod | readonly HttpMethod[];
  readonly action: string;
  readonly handle: (
    req: AuthedRequest,
    res: NextApiResponse<Body | ErrorBody>,
  ) => Promise<unknown>;
}

function allows(
  allowed: HttpMethod | readonly HttpMethod[],
  method: string | undefined,
): boolean {
  return typeof allowed === "string"
    ? allowed === method
    : allowed.some((candidate) => candidate === method);
}

export function authedRoute<Body>(options: AuthedRouteOptions<Body>) {
  return withAuth<Body | ErrorBody>(async (req, res) => {
    if (!allows(options.method, req.method)) {
      res.status(405).json({ error: "Method not allowed" });
      return;
    }
    try {
      await options.handle(req, res);
    } catch (error) {
      console.error(`Error while ${options.action}:`, error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });
}
