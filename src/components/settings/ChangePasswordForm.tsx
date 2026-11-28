import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChangePassword } from "@/hooks/useAccount";
import { WrongPasswordError } from "@/services/users";
import {
  PASSWORD_RULES_ERROR,
  scorePassword,
  validateNewPassword,
} from "@/utils/account";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";
import { toast } from "sonner";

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
  readonly onDone: () => void;
}

const STRENGTH_LABELS = ["", "Weak", "Fair", "Good", "Strong"] as const;
const STRENGTH_SEGMENTS = [1, 2, 3, 4] as const;

function PasswordField({
  id,
  label,
  autoComplete,
  error,
  registration,
}: PasswordFieldProps) {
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
          aria-label={isVisible ? "Hide password" : "Show password"}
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

export function ChangePasswordForm({ onDone }: ChangePasswordFormProps) {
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
  const isGenericError =
    changePassword.isError &&
    !(changePassword.error instanceof WrongPasswordError);

  const handleValidSubmit = (values: PasswordFormValues) => {
    changePassword.mutate(
      { oldPassword: values.currentPassword, newPassword: values.newPassword },
      {
        onSuccess: () => {
          toast.success("Password updated");
          onDone();
        },
        onError: (error) => {
          if (error instanceof WrongPasswordError) {
            setError("currentPassword", { message: error.message });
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
      <PasswordField
        id="security-current-password"
        label="Current password"
        autoComplete="current-password"
        error={errors.currentPassword?.message ?? null}
        registration={register("currentPassword", {
          required: "Enter your current password",
        })}
      />
      <div className="flex flex-col gap-2">
        <PasswordField
          id="security-new-password"
          label="New password"
          autoComplete="new-password"
          error={errors.newPassword?.message ?? null}
          registration={register("newPassword", {
            validate: (value) => validateNewPassword(value) ?? true,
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
          {STRENGTH_LABELS[score] === "" ? (
            PASSWORD_RULES_ERROR
          ) : (
            <>
              <span className="font-medium text-text">
                {STRENGTH_LABELS[score]}
              </span>
              {` · ${PASSWORD_RULES_ERROR}`}
            </>
          )}
        </p>
      </div>
      <PasswordField
        id="security-confirm-password"
        label="Confirm new password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message ?? null}
        registration={register("confirmPassword", {
          validate: (value) =>
            value === getValues("newPassword") || "Passwords don't match",
        })}
      />
      {isGenericError && (
        <Alert variant="destructive" className="py-2 text-xs">
          We couldn&apos;t update your password. Try again.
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
          {changePassword.isPending ? "Updating..." : "Update password"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs"
          disabled={changePassword.isPending}
          onClick={onDone}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
