import { AUTH_ERROR_VALUES, isAuthErrorKey } from "@/utils/authForms";
import { useTranslations } from "next-intl";

export function useAuthErrorText() {
  const t = useTranslations("auth.errors");

  return (message: string | undefined): string | null => {
    if (message === undefined) return null;
    return isAuthErrorKey(message) ? t(message, AUTH_ERROR_VALUES) : message;
  };
}
