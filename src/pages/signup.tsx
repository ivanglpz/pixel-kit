import { AuthLayout } from "@/components/auth/AuthLayout";
import { SignupForm } from "@/components/auth/SignupForm";
import Link from "next/link";

const SignupPage = () => {
  return (
    <AuthLayout
      variant="signup"
      title="Create your account"
      description="Start designing in minutes. It's free."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthLayout>
  );
};
export default SignupPage;
