import type { ShareQuery } from "@/domain/share-route";

export function readShareQuery(
  query: ShareQuery,
  routeParams: readonly string[],
): ShareQuery {
  return Object.fromEntries(
    Object.entries(query).filter(([key]) => !routeParams.includes(key)),
  );
}
