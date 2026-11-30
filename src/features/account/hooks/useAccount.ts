import { editorSessions } from "@/editor/sessions";
import { resetUser } from "@/analytics/client";
import {
  disconnectOAuthAccount,
  removeUserPhoto,
  startOAuthConnect,
  updateUserProfile,
  uploadUserPhoto,
  type UserProfile,
} from "@/features/account/services/users";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import { toast } from "sonner";
import { OAUTH_PROVIDER_LABELS } from "@/domain/oauth";
import { USER_QUERY_KEY } from "./useUser";
import { useTranslations } from "next-intl";

const UNAUTHORIZED_STATUS = 401;
const TIMEOUT_CODE = "ECONNABORTED";

function isUnauthorized(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === UNAUTHORIZED_STATUS;
}

function resolveUploadErrorKey(error: unknown) {
  if (isAxiosError(error) && error.code === TIMEOUT_CODE) {
    return "uploadTimedOut";
  }
  return "uploadFailed";
}

function useExpireSession() {
  const t = useTranslations("toasts");
  const router = useRouter();
  const queryClient = useQueryClient();

  return () => {
    toast.error(t("sessionExpired"));
    Cookies.remove("accessToken");
    resetUser();
    editorSessions.clear();
    queryClient.clear();
    void router.replace("/");
  };
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const expireSession = useExpireSession();

  return useMutation({
    mutationFn: updateUserProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData<UserProfile>([USER_QUERY_KEY], profile);
      void queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY] });
    },
    onError: (error) => {
      if (isUnauthorized(error)) expireSession();
    },
  });
}

export function useUploadAvatar() {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();
  const expireSession = useExpireSession();

  return useMutation({
    mutationFn: uploadUserPhoto,
    onSuccess: (photoUrl) => {
      queryClient.setQueryData<UserProfile>([USER_QUERY_KEY], (previous) =>
        previous === undefined ? previous : { ...previous, photoUrl },
      );
      void queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY] });
    },
    onError: (error) => {
      if (isUnauthorized(error)) {
        expireSession();
        return;
      }
      toast.error(t(resolveUploadErrorKey(error)));
    },
  });
}

export function useRemoveAvatar() {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();
  const expireSession = useExpireSession();

  return useMutation({
    mutationFn: removeUserPhoto,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: [USER_QUERY_KEY] });
      const previousProfile = queryClient.getQueryData<UserProfile>([
        USER_QUERY_KEY,
      ]);
      queryClient.setQueryData<UserProfile>([USER_QUERY_KEY], (previous) =>
        previous === undefined ? previous : { ...previous, photoUrl: null },
      );
      return { previousProfile };
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData<UserProfile>(
        [USER_QUERY_KEY],
        context?.previousProfile,
      );
      if (isUnauthorized(error)) {
        expireSession();
        return;
      }
      toast.error(t("removePhotoFailed"));
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY] }),
  });
}

export function useConnectOAuthAccount() {
  const t = useTranslations("settings.connections");
  const expireSession = useExpireSession();

  return useMutation({
    mutationFn: startOAuthConnect,
    onSuccess: (url) => {
      window.location.assign(url);
    },
    onError: (error) => {
      if (isUnauthorized(error)) {
        expireSession();
        return;
      }
      toast.error(t("toast.connectStartFailed"));
    },
  });
}

export function useDisconnectOAuthAccount() {
  const t = useTranslations("settings.connections");
  const queryClient = useQueryClient();
  const expireSession = useExpireSession();

  return useMutation({
    mutationFn: disconnectOAuthAccount,
    onSuccess: (result, provider) => {
      const label = OAUTH_PROVIDER_LABELS[provider];
      switch (result.kind) {
        case "removed":
          queryClient.setQueryData<UserProfile>([USER_QUERY_KEY], result.user);
          toast.success(t("toast.disconnected", { provider: label }));
          break;
        case "not-connected":
          toast.success(t("toast.disconnected", { provider: label }));
          break;
        case "last-provider":
          toast.error(t("lastMethod"));
          break;
      }
      void queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY] });
    },
    onError: (error) => {
      if (isUnauthorized(error)) expireSession();
    },
  });
}
