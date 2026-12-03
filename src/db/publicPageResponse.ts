import type { ServerResponse } from "node:http";

export interface PublicPagePlan<Props> {
  readonly props: Props;
  readonly status: number | null;
  readonly cacheControl: string | null;
}

export function applyPublicPagePlan(
  res: ServerResponse,
  plan: PublicPagePlan<unknown>,
): void {
  if (plan.status !== null) Object.assign(res, { statusCode: plan.status });
  if (plan.cacheControl !== null) {
    res.setHeader("Cache-Control", plan.cacheControl);
  }
}
