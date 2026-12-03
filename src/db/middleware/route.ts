import type { NextApiRequest, NextApiResponse } from "next";
import { withAuth } from "./auth";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface ErrorBody {
  error: string;
}

export type AuthedRequest = NextApiRequest & { userId: string };

interface FailureBodies<Failure> {
  readonly methodNotAllowed: Failure;
  readonly serverError: Failure;
}

const DEFAULT_FAILURES: FailureBodies<ErrorBody> = {
  methodNotAllowed: { error: "Method not allowed" },
  serverError: { error: "Internal Server Error" },
};

interface AuthedRouteOptions<Body, Failure> {
  readonly method: HttpMethod | readonly HttpMethod[];
  readonly action: string;
  readonly failures?: FailureBodies<Failure>;
  readonly handle: (
    req: AuthedRequest,
    res: NextApiResponse<Body | Failure>,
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

export function authedRoute<Body, Failure = ErrorBody>(
  options: AuthedRouteOptions<Body, Failure>,
) {
  const failures =
    options.failures ?? (DEFAULT_FAILURES as FailureBodies<Failure>);
  return withAuth<Body | Failure>(async (req, res) => {
    if (!allows(options.method, req.method)) {
      res.status(405).json(failures.methodNotAllowed);
      return;
    }
    try {
      await options.handle(req, res);
    } catch (error) {
      console.error(`Error while ${options.action}:`, error);
      res.status(500).json(failures.serverError);
    }
  });
}
