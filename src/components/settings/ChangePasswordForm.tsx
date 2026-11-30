import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChangePassword } from "@/hooks/useAccount";
import { WrongPasswordError } from "@/services/users";
import { scorePassword, validateNewPassword } from "@/utils/account";
import { AUTH_ERROR_VALUES } from "@/utils/authForms";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

interface PasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface PasswordFieldProps {
  readonly id: string;
  readonly label: string;
  readonly autoComplete: "current-password" | "new-password";
  readonly error: string | null;
  readonly registration: UseFormRegisterReturn;
}

interface ChangePasswordFormProps {
  readonly requiresCurrentPassword: boolean;
  readonly onDone: () => void;
}

const STRENGTH_KEYS = [null, "weak", "fair", "good", "strong"] as const;
const STRENGTH_SEGMENTS = [1, 2, 3, 4] as const;

function PasswordField({
  id,
  label,
  autoComplete,
  error,
  registration,
}: PasswordFieldProps) {
  const tFields = useTranslations("auth.fields");
  const [isVisible, setIsVisible] = useState(false);

  const handleToggleVisible = () => setIsVisible((previous) => !previous);

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={isVisible ? "text" : "password"}
          autoComplete={autoComplete}
          aria-invalid={error !== null}
          aria-describedby={error === null ? undefined : `${id}-error`}
          className="pr-10"
          {...registration}
        />
        <IconButton
          aria-label={
            isVisible ? tFields("hidePassword") : tFields("showPassword")
          }
          size="icon-xs"
          className="absolute top-1/2 right-1.5 -translate-y-1/2"
          onClick={handleToggleVisible}
        >
          {isVisible ? (
            <EyeOff aria-hidden="true" />
          ) : (
            <Eye aria-hidden="true" />
          )}
        </IconButton>
      </div>
      {error !== null && (
        <p id={`${id}-error`} className="text-2xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function ChangePasswordForm({
  requiresCurrentPassword,
  onDone,
}: ChangePasswordFormProps) {
  const t = useTranslations("settings.security");
  const tAuth = useTranslations("auth");
  const changePassword = useChangePassword();

  const {
    register,
    handleSubmit,
    control,
    getValues,
    setError,
    formState: { errors, isValid },
  } = useForm<PasswordFormValues>({
    mode: "onTouched",
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const newPassword = useWatch({ control, name: "newPassword" });

  const score = scorePassword(newPassword);
  const strengthKey = STRENGTH_KEYS[score];
  const passwordRules = tAuth("errors.passwordRules", AUTH_ERROR_VALUES);
  const isGenericError =
    changePassword.isError &&
    !(changePassword.error instanceof WrongPasswordError);

  const idleSubmitLabel = requiresCurrentPassword
    ? t("update")
    : t("setPassword");

  const handleValidSubmit = (values: PasswordFormValues) => {
    changePassword.mutate(
      { oldPassword: values.currentPassword, newPassword: values.newPassword },
      {
        onSuccess: () => {
          toast.success(t("passwordUpdated"));
          onDone();
        },
        onError: (error) => {
          if (error instanceof WrongPasswordError) {
            setError("currentPassword", { message: t("wrongPassword") });
          }
        },
      },
    );
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(handleValidSubmit)}
      className="flex max-w-sm flex-col gap-4"
    >
      {requiresCurrentPassword && (
        <PasswordField
          id="security-current-password"
          label={t("currentPassword")}
          autoComplete="current-password"
          error={errors.currentPassword?.message ?? null}
          registration={register("currentPassword", {
            required: t("currentPasswordRequired"),
          })}
        />
      )}
      <div className="flex flex-col gap-2">
        <PasswordField
          id="security-new-password"
          label={t("newPassword")}
          autoComplete="new-password"
          error={errors.newPassword?.message ?? null}
          registration={register("newPassword", {
            validate: (value) =>
              validateNewPassword(value) === null || passwordRules,
            deps: ["confirmPassword"],
          })}
        />
        <div className="flex items-center gap-1" aria-hidden="true">
          {STRENGTH_SEGMENTS.map((segment) => (
            <span
              key={segment}
              className={
                segment <= score
                  ? "h-1 flex-1 rounded-full bg-brand"
                  : "h-1 flex-1 rounded-full bg-field"
              }
            />
          ))}
        </div>
        <p role="status" className="text-2xs text-subtle">
          {strengthKey === null ? (
            passwordRules
          ) : (
            <>
              <span className="font-medium text-text">
                {tAuth(`strength.${strengthKey}`)}
              </span>
              {` · ${passwordRules}`}
            </>
          )}
        </p>
      </div>
      <PasswordField
        id="security-confirm-password"
        label={t("confirmPassword")}
        autoComplete="new-password"
        error={errors.confirmPassword?.message ?? null}
        registration={register("confirmPassword", {
          validate: (value) =>
            value === getValues("newPassword") || t("passwordsMismatch"),
        })}
      />
      {isGenericError && (
        <Alert variant="destructive" className="py-2 text-xs">
          {t("updateError")}
        </Alert>
      )}
      <div className="flex gap-2">
        <Button
          type="submit"
          size="sm"
          className="bg-brand text-xs text-on-brand hover:bg-brand/90"
          disabled={!isValid || changePassword.isPending}
        >
          {changePassword.isPending && (
            <Loader2
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
          )}
          {changePassword.isPending ? t("updating") : idleSubmitLabel}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs"
          disabled={changePassword.isPending}
          onClick={onDone}
        >
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}
