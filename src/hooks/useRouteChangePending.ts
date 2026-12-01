import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export function useRouteChangePending(): boolean {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    const start = (_url: string, options: { readonly shallow: boolean }) => {
      if (!options.shallow) setIsPending(true);
    };
    const end = () => setIsPending(false);
    router.events.on("routeChangeStart", start);
    router.events.on("routeChangeComplete", end);
    router.events.on("routeChangeError", end);
    return () => {
      router.events.off("routeChangeStart", start);
      router.events.off("routeChangeComplete", end);
      router.events.off("routeChangeError", end);
    };
  }, [router.events]);

  return isPending;
}
