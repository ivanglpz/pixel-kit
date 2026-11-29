import { Alert } from "@/components/ui/alert";
import { useLogin } from "@/hooks/useAuth";
import { useAuthErrorText } from "@/hooks/useAuthErrorText";
import {
  loginSchema,
  readAuthFailure,
  toLoginError,
  type LoginFormValues,
} from "@/utils/authForms";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { AuthField, PasswordField } from "./AuthField";
import { AuthSubmitButton } from "./AuthSubmitButton";

export function LoginForm() {
  const login = useLogin();
  const t = useTranslations("auth");
  const errorText = useAuthErrorText();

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
        label={t("fields.email")}
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder={t("fields.emailPlaceholder")}
        readOnly={isLocked}
        error={errorText(errors.email?.message)}
        {...register("email", { onChange: handleFieldChange })}
      />
      <PasswordField
        id="password"
        label={t("fields.password")}
        autoComplete="current-password"
        readOnly={isLocked}
        error={errorText(errors.password?.message)}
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
          label={t("login.submit")}
          pendingLabel={t("login.pending")}
          isPending={login.isPending}
          isSuccess={login.isSuccess}
        />
      </div>
    </form>
  );
}
