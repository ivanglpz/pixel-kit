import { AuthLayout } from "@/components/auth/AuthLayout";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { Seo } from "@/components/seo";
import { useAuthNext } from "@/hooks/useAuthNext";
import { readServiceEnv } from "@/server/services";
import {
  enabledOAuthProviders,
  toOAuthErrorCode,
  type OAuthErrorCode,
  type OAuthProvider,
} from "@/utils/oauth";
import type { GetServerSideProps } from "next";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

interface AuthPageProps {
  readonly oauthProviders: OAuthProvider[];
  readonly oauthError: OAuthErrorCode | null;
}

const LEGAL_LINK_CLASS =
  "font-medium text-foreground underline-offset-4 hover:underline";

export const getServerSideProps: GetServerSideProps<AuthPageProps> = async ({
  query,
}) => ({
  props: {
    oauthProviders: enabledOAuthProviders(readServiceEnv()),
    oauthError: toOAuthErrorCode(query.oauthError),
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

const LoginPage = ({ oauthProviders, oauthError }: AuthPageProps) => {
  const next = useAuthNext();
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
