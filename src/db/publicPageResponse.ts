import type { ServerResponse } from "node:http";
import type { GetServerSidePropsResult } from "next";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";

export type PublicPagePlan<Props> =
  | {
      readonly kind: "page";
      readonly props: Props;
      readonly status: number | null;
      readonly cacheControl: string | null;
    }
  | { readonly kind: "redirect"; readonly destination: string };

export function toServerSideResult<Props>(
  res: ServerResponse,
  plan: PublicPagePlan<Props>,
): GetServerSidePropsResult<Props> {
  if (plan.kind === "redirect") {
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    return { redirect: { destination: plan.destination, permanent: true } };
  }
  if (plan.status !== null) Object.assign(res, { statusCode: plan.status });
  if (plan.cacheControl !== null) {
    res.setHeader("Cache-Control", plan.cacheControl);
  }
  return { props: plan.props };
}
