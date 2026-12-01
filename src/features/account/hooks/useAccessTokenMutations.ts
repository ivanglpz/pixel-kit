import { track } from "@/analytics/client";
import type { TokenCreationSource } from "@/domain/access-tokens";
import {
  createAccessToken,
  revokeAccessToken,
  TokenLimitError,
} from "@/features/account/services/access-tokens";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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

export function useCreateAccessToken(source: TokenCreationSource) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: createAccessToken,
    onSuccess: () => {
      track("access_token_created", { source });
      void queryClient.invalidateQueries({
        queryKey: [ACCESS_TOKENS_QUERY_KEY],
      });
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
      track("access_token_revoked");
      void queryClient.invalidateQueries({
        queryKey: [ACCESS_TOKENS_QUERY_KEY],
      });
      toast.success(t("tokenRevoked"));
    },
  });
}
