import type { NextApiResponse } from "next";
import type { ScopeAssetAccess } from "../assetAccess";
import { authedRoute, type AuthedRequest } from "./route";

export interface AssetFailure {
  readonly error: string;
  readonly reason: string;
}

const ASSET_FAILURES = {
  methodNotAllowed: {
    error: "Method not allowed",
    reason: "method-not-allowed",
  },
  serverError: { error: "Internal Server Error", reason: "server-error" },
} as const;

interface AssetRouteOptions<Body> {
  readonly method: "GET" | "POST";
  readonly action: string;
  readonly serverMessage?: string;
  readonly handle: (
    req: AuthedRequest,
    res: NextApiResponse<Body | AssetFailure>,
  ) => Promise<unknown>;
}

export function assetRoute<Body>(options: AssetRouteOptions<Body>) {
  const { serverMessage, ...route } = options;
  return authedRoute<Body, AssetFailure>({
    ...route,
    failures:
      serverMessage === undefined
        ? ASSET_FAILURES
        : {
            ...ASSET_FAILURES,
            serverError: { error: serverMessage, reason: "server-error" },
          },
  });
}

type RejectedScope = Exclude<ScopeAssetAccess, { kind: "member" }>;

export function rejectScopeAccess(
  res: NextApiResponse<AssetFailure>,
  access: ScopeAssetAccess,
): access is RejectedScope {
  if (access.kind === "not-found") {
    res.status(404).json({ error: "Not found", reason: "not-found" });
  }
  if (access.kind === "not-member") {
    res.status(403).json({ error: "Not authorized", reason: "forbidden" });
  }
  return access.kind !== "member";
}
