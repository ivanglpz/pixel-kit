import {
  createAccessToken,
  revokeAccessToken,
  TokenLimitError,
} from "@/services/accessTokens";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import posthog from "posthog-js";
import { toast } from "sonner";
import { ACCESS_TOKENS_QUERY_KEY } from "./useAccessTokens";
import { useTranslations } from "next-intl";

export type CreateTokenError =
  | { readonly kind: "limit-reached"; readonly limit: number }
  | { readonly kind: "failed" };

function toCreateTokenError(error: Error | null): CreateTokenError | null {
  if (error === null) return null;
  return error instanceof TokenLimitError
    ? { kind: "limit-reached", limit: error.limit }
    : { kind: "failed" };
}

export function useCreateAccessToken() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: createAccessToken,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [ACCESS_TOKENS_QUERY_KEY],
      });
      posthog.capture("access_token_created");
    },
  });

  return {
    create: mutation.mutate,
    reset: mutation.reset,
    isPending: mutation.isPending,
    error: toCreateTokenError(mutation.error),
  };
}

export function useRevokeAccessToken() {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: revokeAccessToken,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [ACCESS_TOKENS_QUERY_KEY],
      });
      posthog.capture("access_token_revoked");
      toast.success(t("tokenRevoked"));
    },
  });
}
