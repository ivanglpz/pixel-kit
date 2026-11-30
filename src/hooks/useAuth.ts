import { track } from "@/services/analytics";
import { createUser, loginUser } from "@/services/users";
import { safeNext } from "@/utils/authRedirect";
import { buildHomeHref } from "@/utils/organizationRoutes";
import { useMutation } from "@tanstack/react-query";
import type { AxiosResponse } from "axios";
import Cookies from "js-cookie";
import { useRouter } from "next/router";

function useEnterApp() {
  const router = useRouter();

  return (response: AxiosResponse) => {
    Cookies.set("accessToken", response.data?.token);
    void router.push(safeNext(router.query.next) ?? buildHomeHref());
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
