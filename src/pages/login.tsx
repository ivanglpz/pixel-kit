import { AuthLayout } from "@/components/auth/AuthLayout";
import { Seo } from "@/components/seo";
import { LoginForm } from "@/components/auth/LoginForm";
import { useAuthNext } from "@/hooks/useAuth";
import { withAuthNext } from "@/utils/remix";
import { useTranslations } from "next-intl";
import Link from "next/link";

const LoginPage = () => {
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
        variant="login"
        title={t("title")}
        description={t("description")}
        footer={
          <>
            {t("noAccount")}{" "}
            <Link
              href={withAuthNext("/signup", next)}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {t("createOne")}
            </Link>
          </>
        }
      >
        <LoginForm />
      </AuthLayout>
    </>
  );
};
export default LoginPage;
