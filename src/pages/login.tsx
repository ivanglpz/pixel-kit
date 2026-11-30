import { AuthLayout } from "@/components/auth/AuthLayout";
import { Seo } from "@/components/seo";
import { LoginForm } from "@/components/auth/LoginForm";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import {
  enabledOAuthProviders,
  toOAuthErrorCode,
  type OAuthErrorCode,
  type OAuthProvider,
} from "@/utils/oauth";
import { buildAuthEntryHref, safeNext } from "@/utils/authRedirect";
import type { GetServerSideProps, Route } from "next";

interface AuthPageProps {
  readonly oauthProviders: OAuthProvider[];
  readonly oauthError: OAuthErrorCode | null;
  readonly next: Route | null;
}

export const getServerSideProps: GetServerSideProps<AuthPageProps> = async ({
  query,
}) => ({
  props: {
    oauthProviders: enabledOAuthProviders(process.env),
    oauthError: toOAuthErrorCode(query.oauthError),
    next: safeNext(query.next),
  },
});

const LoginPage = ({ oauthProviders, oauthError, next }: AuthPageProps) => {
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
        variant="login"
        title={t("title")}
        description={t("description")}
        footer={
          <>
            {t("noAccount")}{" "}
            <Link
              href={buildAuthEntryHref("signup", next)}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {t("createOne")}
            </Link>
          </>
        }
      >
        <OAuthButtons
          providers={oauthProviders}
          error={oauthError}
          next={next}
        />
        <LoginForm />
      </AuthLayout>
    </>
  );
};
export default LoginPage;
