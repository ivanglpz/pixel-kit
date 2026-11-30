import { track } from "@/services/analytics";
import { createUser, loginUser } from "@/services/users";
import { buildHomeHref } from "@/utils/organizationRoutes";
import { AUTH_NEXT_PARAM, readAuthNext } from "@/utils/remix";
import { useMutation } from "@tanstack/react-query";
import type { AxiosResponse } from "axios";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import type { Route } from "next";

export function useAuthNext(): Route | null {
  const router = useRouter();
  return readAuthNext(router.query[AUTH_NEXT_PARAM]);
}

function useEnterApp() {
  const router = useRouter();
  const next = useAuthNext();

  return (response: AxiosResponse) => {
    Cookies.set("accessToken", response.data?.token);
    void router.push(next === null ? buildHomeHref() : next);
  };
}

export function useLogin() {
  const enterApp = useEnterApp();
  return useMutation({
    mutationFn: loginUser,
    onSuccess: (response) => {
      track("logged_in", { method: "password" });
      enterApp(response);
    },
  });
}

export function useSignup() {
  const enterApp = useEnterApp();
  return useMutation({
    mutationFn: createUser,
    onSuccess: (response) => {
      track("signed_up", { method: "password" });
      enterApp(response);
    },
  });
}
