import { Alert } from "@/components/ui/alert";
import { useSignup } from "@/hooks/useAuth";
import { useAuthErrorText } from "@/hooks/useAuthErrorText";
import {
  readAuthFailure,
  signupSchema,
  toSignupError,
  type SignupFormValues,
} from "@/utils/authForms";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { AuthField, PasswordField } from "./AuthField";
import { AuthSubmitButton } from "./AuthSubmitButton";
import { PasswordStrength } from "./PasswordStrength";

export function SignupForm() {
  const signup = useSignup();
  const t = useTranslations("auth");
  const errorText = useAuthErrorText();

  const {
    register,
    handleSubmit,
    control,
    setFocus,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    mode: "onTouched",
    defaultValues: { fullName: "", email: "", password: "" },
  });

  const password = useWatch({ control, name: "password" });

  const failure = signup.isError
    ? toSignupError(readAuthFailure(signup.error))
    : null;
  const formError = failure?.field === null ? failure : null;
  const isLocked = signup.isPending || signup.isSuccess;
  const isEmailTaken = failure?.field === "email";
  const emailError = errorText(
    isEmailTaken ? failure.message : errors.email?.message,
  );

  const handleFieldChange = () => {
    if (signup.isError) signup.reset();
  };

  const handleValidSubmit = (values: SignupFormValues) => {
    signup.mutate(values, {
      onError: (error) => {
        if (toSignupError(readAuthFailure(error)).field === "email") {
          setFocus("email");
        }
      },
    });
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(handleValidSubmit)}
      className="flex flex-col gap-4"
    >
      <AuthField
        id="fullName"
        label={t("fields.fullName")}
        type="text"
        autoComplete="name"
        placeholder={t("fields.fullNamePlaceholder")}
        readOnly={isLocked}
        error={errorText(errors.fullName?.message)}
        {...register("fullName", { onChange: handleFieldChange })}
      />
      <AuthField
        id="email"
        label={t("fields.email")}
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder={t("fields.emailPlaceholder")}
        readOnly={isLocked}
        error={emailError}
        errorAction={
          isEmailTaken ? (
            <Link
              href="/login"
              className="font-medium text-foreground underline underline-offset-4"
            >
              {t("signup.loginInstead")}
            </Link>
          ) : undefined
        }
        {...register("email", { onChange: handleFieldChange })}
      />
      <PasswordField
        id="password"
        label={t("fields.password")}
        autoComplete="new-password"
        readOnly={isLocked}
        error={errorText(errors.password?.message)}
        hint={
          <PasswordStrength
            password={password}
            showRules={errors.password === undefined}
          />
        }
        {...register("password", { onChange: handleFieldChange })}
      />
      {formError !== null && (
        <Alert variant="destructive" className="border-destructive/30">
          <CircleAlert aria-hidden="true" />
          <span>{errorText(formError.message)}</span>
        </Alert>
      )}
      <div className="pt-2">
        <AuthSubmitButton
          label={t("signup.submit")}
          pendingLabel={t("signup.pending")}
          isPending={signup.isPending}
          isSuccess={signup.isSuccess}
        />
      </div>
    </form>
  );
}
