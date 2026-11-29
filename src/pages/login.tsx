import { AuthLayout } from "@/components/auth/AuthLayout";
import { LoginForm } from "@/components/auth/LoginForm";
import { useTranslations } from "next-intl";
import Link from "next/link";

const LoginPage = () => {
  const t = useTranslations("auth.login");

  return (
    <AuthLayout
      variant="login"
      title={t("title")}
      description={t("description")}
      footer={
        <>
          {t("noAccount")}{" "}
          <Link
            href="/signup"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {t("createOne")}
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
};
export default LoginPage;
