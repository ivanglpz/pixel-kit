import { track } from "@/analytics/client";
import { OAUTH_ERROR_PARAM, OAUTH_PROVIDER_PARAM } from "@/domain/auth-next";
import {
  isOAuthProvider,
  toOAuthErrorCode,
  type OAuthErrorCode,
} from "@/domain/oauth";
import { useRouter } from "next/router";
import { useEffect } from "react";

export function useOAuthError(): OAuthErrorCode | null {
  const router = useRouter();
  const error = toOAuthErrorCode(router.query[OAUTH_ERROR_PARAM]);
  const providerParam = router.query[OAUTH_PROVIDER_PARAM];
  const provider = isOAuthProvider(providerParam) ? providerParam : "unknown";

  useEffect(() => {
    if (error === null) return;
    track("login_failed", { provider, reason: error });
  }, [error, provider]);

  return error;
}
