import {
  ACCOUNT_LINK_COOKIE,
  parseAccountLinkResult,
  type AccountLinkResult,
} from "@/domain/account-linking";
import { OAUTH_PROVIDER_LABELS } from "@/domain/oauth";
import { useQueryClient } from "@tanstack/react-query";
import Cookies from "js-cookie";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent } from "react";
import { toast } from "sonner";
import { USER_QUERY_KEY } from "./useUser";

export function useAccountLinkResult(onResult: () => void) {
  const t = useTranslations("settings.connections");
  const queryClient = useQueryClient();

  const showResult = useEffectEvent((result: AccountLinkResult) => {
    const provider = OAUTH_PROVIDER_LABELS[result.provider];
    switch (result.kind) {
      case "connected":
        toast.success(t("toast.connected", { provider }));
        break;
      case "failed":
        toast.error(t(`errors.${result.reason}`, { provider }));
        break;
    }
    void queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY] });
    onResult();
  });

  useEffect(() => {
    const value = Cookies.get(ACCOUNT_LINK_COOKIE);
    if (value === undefined) return;
    Cookies.remove(ACCOUNT_LINK_COOKIE, { path: "/" });
    const result = parseAccountLinkResult(value);
    if (result !== null) showResult(result);
  }, []);
}
