import type { NextApiRequest, NextApiResponse } from "next";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";
import { reportError } from "@/utils/report-error";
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

export interface ReasonedFailure {
  readonly error: string;
  readonly reason: string;
}

export const REASONED_FAILURES: FailureBodies<ReasonedFailure> = {
  methodNotAllowed: {
    error: "Method not allowed",
    reason: "method-not-allowed",
  },
  serverError: { error: "Internal Server Error", reason: "server-error" },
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
      res.setHeader("Allow", [options.method].flat().join(", "));
      res.status(405).json(failures.methodNotAllowed);
      return;
    }
    try {
      await options.handle(req, res);
    } catch (error) {
      reportError(`Error while ${options.action}:`, error);
      res.status(500).json(failures.serverError);
    }
  });
}

interface PublicReadRouteOptions<Body> {
  readonly handle: (
    req: NextApiRequest,
    res: NextApiResponse<Body | ErrorBody>,
  ) => Promise<unknown>;
  readonly action: string;
  readonly serverMessage?: string;
}

export function publicReadRoute<Body>(options: PublicReadRouteOptions<Body>) {
  return async (
    req: NextApiRequest,
    res: NextApiResponse<Body | ErrorBody>,
  ): Promise<void> => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("Allow", "GET, HEAD");
      res.status(405).json({ error: "Method not allowed" });
      return;
    }
    try {
      await options.handle(req, res);
    } catch (error) {
      reportError(`Error while ${options.action}:`, error);
      res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
      res
        .status(500)
        .json({ error: options.serverMessage ?? "Internal Server Error" });
    }
  };
}
