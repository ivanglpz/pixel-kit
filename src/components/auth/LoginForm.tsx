import { Alert } from "@/components/ui/alert";
import { useLogin } from "@/hooks/useAuth";
import {
  loginSchema,
  readAuthFailure,
  toLoginError,
  type LoginFormValues,
} from "@/utils/authForms";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm } from "react-hook-form";
import { AuthField, PasswordField } from "./AuthField";
import { AuthSubmitButton } from "./AuthSubmitButton";

export function LoginForm() {
  const login = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  const formError = login.isError
    ? toLoginError(readAuthFailure(login.error))
    : null;
  const isLocked = login.isPending || login.isSuccess;

  const handleFieldChange = () => {
    if (login.isError) login.reset();
  };

  const handleValidSubmit = (values: LoginFormValues) => {
    login.mutate(values);
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(handleValidSubmit)}
      className="flex flex-col gap-4"
    >
      <AuthField
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@studio.com"
        readOnly={isLocked}
        error={errors.email?.message ?? null}
        {...register("email", { onChange: handleFieldChange })}
      />
      <PasswordField
        id="password"
        label="Password"
        autoComplete="current-password"
        readOnly={isLocked}
        error={errors.password?.message ?? null}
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
          label="Log in"
          pendingLabel="Logging in…"
          isPending={login.isPending}
          isSuccess={login.isSuccess}
        />
      </div>
    </form>
  );
}
