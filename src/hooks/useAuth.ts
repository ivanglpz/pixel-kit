import { createUser, loginUser, meUser } from "@/services/users";
import { buildHomeHref } from "@/utils/organizationRoutes";
import { useMutation } from "@tanstack/react-query";
import type { AxiosResponse } from "axios";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import posthog from "posthog-js";

function useEnterApp(event: "user_logged_in" | "user_signed_up") {
  const router = useRouter();

  return async (response: AxiosResponse) => {
    Cookies.set("accessToken", response.data?.token);
    try {
      const user = await meUser();
      const { identifyPostHogUser } = await import(
        "../../instrumentation-client"
      );
      identifyPostHogUser(user);
      posthog.capture(event);
    } catch {}
    void router.push(buildHomeHref());
  };
}

export function useLogin() {
  const enterApp = useEnterApp("user_logged_in");
  return useMutation({ mutationFn: loginUser, onSuccess: enterApp });
}

export function useSignup() {
  const enterApp = useEnterApp("user_signed_up");
  return useMutation({ mutationFn: createUser, onSuccess: enterApp });
}
