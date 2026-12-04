import { LOGIN_PATH, PRIVACY_PATH, TERMS_PATH } from "@/config/trust";
import { Seo } from "@/components/seo";
import type { OAuthProvider } from "@/domain/oauth";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";
import { useAuthNext } from "../hooks/useAuthNext";
import { useOAuthError } from "../hooks/useOAuthError";
import { AuthLayout } from "./AuthLayout";
import { OAuthButtons } from "./OAuthButtons";

interface LoginViewProps {
  readonly oauthProviders: readonly OAuthProvider[];
  readonly hero: ReactNode;
}

const LEGAL_LINK_CLASS =
  "font-medium text-foreground underline-offset-4 hover:underline";

function TermsLink(chunks: ReactNode) {
  return (
    <Link href={TERMS_PATH} className={LEGAL_LINK_CLASS}>
      {chunks}
    </Link>
  );
}

function PrivacyLink(chunks: ReactNode) {
  return (
    <Link href={PRIVACY_PATH} className={LEGAL_LINK_CLASS}>
      {chunks}
    </Link>
  );
}

export function LoginView({ oauthProviders, hero }: LoginViewProps) {
  const next = useAuthNext();
  const oauthError = useOAuthError();
  const t = useTranslations("auth.login");
  const tSeo = useTranslations("seo.login");

  return (
    <>
      <Seo
        title={tSeo("title")}
        description={tSeo("description")}
        path={LOGIN_PATH}
        image={null}
        type="website"
        noindex={false}
        keywords={null}
        modifiedTime={null}
        structuredData={null}
      />
      <AuthLayout
        title={t("title")}
        description={t("description")}
        footer={t.rich("footer", { terms: TermsLink, privacy: PrivacyLink })}
        hero={hero}
      >
        <OAuthButtons
          providers={oauthProviders}
          error={oauthError}
          next={next}
        />
      </AuthLayout>
    </>
  );
}
