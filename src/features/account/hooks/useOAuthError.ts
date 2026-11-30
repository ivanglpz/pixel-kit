import { toOAuthErrorCode, type OAuthErrorCode } from "@/utils/oauth";
import { useRouter } from "next/router";

export function useOAuthError(): OAuthErrorCode | null {
  const router = useRouter();
  return toOAuthErrorCode(router.query.oauthError);
}
