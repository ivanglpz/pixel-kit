import {
  AuthLayout,
  OAuthButtons,
  useAuthNext,
  useOAuthError,
} from "@/features/account";
import { Seo } from "@/components/seo";
import { AuthCanvasHero } from "@/features/marketing";
import { enabledOAuthProviders, type OAuthProvider } from "@/domain/oauth";
import type { GetStaticProps } from "next";
import { readServiceEnv } from "@/config/services";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

interface AuthPageProps {
  readonly oauthProviders: readonly OAuthProvider[];
}

const LEGAL_LINK_CLASS =
  "font-medium text-foreground underline-offset-4 hover:underline";

export const getStaticProps: GetStaticProps<AuthPageProps> = async () => ({
  props: {
    oauthProviders: enabledOAuthProviders(readServiceEnv()),
  },
});

function TermsLink(chunks: ReactNode) {
  return (
    <Link href="/terms" className={LEGAL_LINK_CLASS}>
      {chunks}
    </Link>
  );
}

function PrivacyLink(chunks: ReactNode) {
  return (
    <Link href="/privacy" className={LEGAL_LINK_CLASS}>
      {chunks}
    </Link>
  );
}

const LoginPage = ({ oauthProviders }: AuthPageProps) => {
  const next = useAuthNext();
  const oauthError = useOAuthError();
  const t = useTranslations("auth.login");
  const tSeo = useTranslations("seo.login");

  return (
    <>
      <Seo
        title={tSeo("title")}
        description={tSeo("description")}
        path="/login"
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
        hero={<AuthCanvasHero />}
      >
        <OAuthButtons
          providers={oauthProviders}
          error={oauthError}
          next={next}
        />
      </AuthLayout>
    </>
  );
};
export default LoginPage;
