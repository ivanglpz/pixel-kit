import { OAuthProviderButton } from "./OAuthProviderButton";
import { Alert } from "@/components/ui/alert";
import type { OAuthErrorCode, OAuthProvider } from "@/domain/oauth";
import { cn } from "@/lib/utils";
import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/router";
import { usePressedProvider } from "@/features/account/hooks/usePressedProvider";

interface OAuthButtonsProps {
  readonly providers: readonly OAuthProvider[];
  readonly error: OAuthErrorCode | null;
  readonly next: string | null;
}

export function OAuthButtons({ providers, error, next }: OAuthButtonsProps) {
  const t = useTranslations("auth.oauth");
  const [pressed, setPressed] = usePressedProvider();
  const { isReady } = useRouter();

  return (
    <div className="flex flex-col gap-4">
      {error !== null && (
        <Alert variant="destructive" className="border-destructive/30">
          <CircleAlert aria-hidden="true" />
          <span>{t(`errors.${error}`)}</span>
        </Alert>
      )}
      {providers.length === 0 ? (
        <Alert>
          <CircleAlert aria-hidden="true" />
          <span>{t("unavailable")}</span>
        </Alert>
      ) : (
        <div
          aria-busy={!isReady}
          className={cn(
            "flex min-w-0 flex-col gap-2",
            !isReady && "pointer-events-none",
          )}
        >
          {providers.map((provider) => (
            <OAuthProviderButton
              key={provider}
              provider={provider}
              next={next}
              source="login"
              pressed={pressed}
              onPress={setPressed}
            />
          ))}
        </div>
      )}
    </div>
  );
}
