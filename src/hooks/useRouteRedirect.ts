import type { Route } from "next";
import { useRouter } from "next/router";
import { useEffect } from "react";

export function useRouteRedirect(href: Route | null) {
  const router = useRouter();

  useEffect(() => {
    if (href === null) return;
    void router.replace(href);
  }, [router, href]);
}
