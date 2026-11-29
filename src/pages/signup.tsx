import { AuthLayout } from "@/components/auth/AuthLayout";
import { SignupForm } from "@/components/auth/SignupForm";
import { useTranslations } from "next-intl";
import Link from "next/link";

const SignupPage = () => {
  const t = useTranslations("auth.signup");
  const tCommon = useTranslations("common");

  return (
    <AuthLayout
      variant="signup"
      title={t("title")}
      description={t("description")}
      footer={
        <>
          {t("hasAccount")}{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {tCommon("login")}
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthLayout>
  );
};
export default SignupPage;
