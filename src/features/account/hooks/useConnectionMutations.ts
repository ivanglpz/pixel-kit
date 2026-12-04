import {
  revokeConnection,
  submitConsent,
} from "@/features/account/services/oauth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { CONNECTIONS_QUERY_KEY } from "./useConnections";

export function useRevokeConnection() {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: revokeConnection,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [CONNECTIONS_QUERY_KEY],
      });
      toast.success(t("connectionRevoked"));
    },
  });
}

export function useSubmitConsent() {
  return useMutation({
    mutationFn: submitConsent,
    onSuccess: (redirectTo) => {
      window.location.assign(redirectTo);
    },
  });
}
