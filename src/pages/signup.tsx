import { AuthLayout } from "@/components/auth/AuthLayout";
import { Seo } from "@/components/seo";
import { SignupForm } from "@/components/auth/SignupForm";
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

const SignupPage = ({ oauthProviders, oauthError, next }: AuthPageProps) => {
  const t = useTranslations("auth.signup");
  const tCommon = useTranslations("common");

  const tSeo = useTranslations("seo.signup");

  return (
    <>
      <Seo
        title={tSeo("title")}
        description={tSeo("description")}
        path="/signup"
        image={null}
        type="website"
        noindex={false}
        keywords={null}
        modifiedTime={null}
        structuredData={null}
      />
      <AuthLayout
        variant="signup"
        title={t("title")}
        description={t("description")}
        footer={
          <>
            {t("hasAccount")}{" "}
            <Link
              href={buildAuthEntryHref("login", next)}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {tCommon("login")}
            </Link>
          </>
        }
      >
        <OAuthButtons
          providers={oauthProviders}
          error={oauthError}
          next={next}
        />
        <SignupForm />
      </AuthLayout>
    </>
  );
};
export default SignupPage;
