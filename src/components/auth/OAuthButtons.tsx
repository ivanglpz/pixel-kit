import { Alert } from "@/components/ui/alert";
import { OAuthProviderButton } from "@/components/auth/OAuthProviderButton";
import type { OAuthErrorCode, OAuthProvider } from "@/utils/oauth";
import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Route } from "next";

interface OAuthButtonsProps {
  readonly providers: readonly OAuthProvider[];
  readonly error: OAuthErrorCode | null;
  readonly next: Route | null;
}

export function OAuthButtons({ providers, error, next }: OAuthButtonsProps) {
  const t = useTranslations("auth.oauth");

  if (providers.length === 0 && error === null) return null;

  return (
    <div className="flex flex-col gap-4">
      {error !== null && (
        <Alert variant="destructive" className="border-destructive/30">
          <CircleAlert aria-hidden="true" />
          <span>{t(`errors.${error}`)}</span>
        </Alert>
      )}
      {providers.length > 0 && (
        <>
          <div className="flex flex-col gap-2">
            {providers.map((provider) => (
              <OAuthProviderButton
                key={provider}
                provider={provider}
                next={next}
                size="default"
              />
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
            <span>{t("divider")}</span>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </div>
        </>
      )}
    </div>
  );
}
