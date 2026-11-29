import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { useTranslations } from "next-intl";

type AuthInputProps = Omit<
  ComponentProps<typeof Input>,
  "id" | "aria-invalid" | "aria-describedby"
>;

interface AuthFieldProps extends AuthInputProps {
  readonly id: string;
  readonly label: string;
  readonly error: string | null;
  readonly errorAction?: ReactNode;
  readonly hint?: ReactNode;
}

interface FieldErrorProps {
  readonly id: string;
  readonly message: string;
  readonly action?: ReactNode;
}

function buildDescribedBy(id: string, hasError: boolean, hasHint: boolean) {
  const ids = [hasError && `${id}-error`, hasHint && `${id}-hint`].filter(
    (value) => typeof value === "string",
  );
  return ids.length === 0 ? undefined : ids.join(" ");
}

function FieldError({ id, message, action }: FieldErrorProps) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm text-destructive">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        {message}
        {action !== undefined && <> {action}</>}
      </span>
    </p>
  );
}

export function AuthField({
  id,
  label,
  error,
  errorAction,
  hint,
  className,
  ...inputProps
}: AuthFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={error !== null}
        aria-describedby={buildDescribedBy(
          id,
          error !== null,
          hint !== undefined,
        )}
        className={cn("h-10", className)}
        {...inputProps}
      />
      {error !== null && (
        <FieldError id={`${id}-error`} message={error} action={errorAction} />
      )}
      {hint !== undefined && <div id={`${id}-hint`}>{hint}</div>}
    </div>
  );
}

export function PasswordField({
  id,
  label,
  error,
  hint,
  className,
  ...inputProps
}: Omit<AuthFieldProps, "type" | "errorAction">) {
  const [isVisible, setIsVisible] = useState(false);
  const t = useTranslations("auth.fields");

  const handleToggleVisible = () => setIsVisible((previous) => !previous);

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={isVisible ? "text" : "password"}
          aria-invalid={error !== null}
          aria-describedby={buildDescribedBy(
            id,
            error !== null,
            hint !== undefined,
          )}
          className={cn("h-10 pr-11", className)}
          {...inputProps}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-md"
          aria-label={isVisible ? t("hidePassword") : t("showPassword")}
          aria-pressed={isVisible}
          aria-controls={id}
          className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
          onMouseDown={(event) => event.preventDefault()}
          onClick={handleToggleVisible}
        >
          {isVisible ? (
            <EyeOff aria-hidden="true" />
          ) : (
            <Eye aria-hidden="true" />
          )}
        </Button>
      </div>
      {error !== null && <FieldError id={`${id}-error`} message={error} />}
      {hint !== undefined && <div id={`${id}-hint`}>{hint}</div>}
    </div>
  );
}
