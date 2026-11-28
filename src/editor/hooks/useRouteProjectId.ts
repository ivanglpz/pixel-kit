import { useRouter } from "next/router";

export function useRouteProjectId(): string | null {
  const router = useRouter();
  return typeof router.query.id === "string" ? router.query.id : null;
}
