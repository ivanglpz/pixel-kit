import { Alert } from "@/components/ui/alert";
import { useSignup } from "@/hooks/useAuth";
import {
  readAuthFailure,
  signupSchema,
  toSignupError,
  type SignupFormValues,
} from "@/utils/authForms";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { AuthField, PasswordField } from "./AuthField";
import { AuthSubmitButton } from "./AuthSubmitButton";
import { PasswordStrength } from "./PasswordStrength";

export function SignupForm() {
  const signup = useSignup();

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
  const emailError = isEmailTaken
    ? failure.message
    : (errors.email?.message ?? null);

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
        label="Full name"
        type="text"
        autoComplete="name"
        placeholder="Ada Lovelace"
        readOnly={isLocked}
        error={errors.fullName?.message ?? null}
        {...register("fullName", { onChange: handleFieldChange })}
      />
      <AuthField
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@studio.com"
        readOnly={isLocked}
        error={emailError}
        errorAction={
          isEmailTaken ? (
            <Link
              href="/login"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Log in instead
            </Link>
          ) : undefined
        }
        {...register("email", { onChange: handleFieldChange })}
      />
      <PasswordField
        id="password"
        label="Password"
        autoComplete="new-password"
        readOnly={isLocked}
        error={errors.password?.message ?? null}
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
          <span>{formError.message}</span>
        </Alert>
      )}
      <div className="pt-2">
        <AuthSubmitButton
          label="Create account"
          pendingLabel="Creating account…"
          isPending={signup.isPending}
          isSuccess={signup.isSuccess}
        />
      </div>
    </form>
  );
}
