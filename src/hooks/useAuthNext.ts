import { AUTH_NEXT_PARAM, readAuthNext } from "@/utils/remix";
import type { Route } from "next";
import { useRouter } from "next/router";

export function useAuthNext(): Route | null {
  const router = useRouter();
  return readAuthNext(router.query[AUTH_NEXT_PARAM]);
}
