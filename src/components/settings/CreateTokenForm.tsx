import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CreateTokenError } from "@/hooks/useAccessTokenMutations";
import { validateTokenName } from "@/utils/accessTokens";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

interface TokenFormValues {
  name: string;
}

interface CreateTokenFormProps {
  readonly isPending: boolean;
  readonly error: CreateTokenError | null;
  readonly autoFocus: boolean;
  readonly onCreate: (name: string) => void;
}

const NAME_INPUT_ID = "access-token-name";
const NAME_ERROR_ID = `${NAME_INPUT_ID}-error`;

function describeCreateError(error: CreateTokenError): string {
  if (error.kind === "limit-reached") {
    return `You've reached the limit of ${error.limit} tokens. Revoke one to create another.`;
  }
  return "We couldn't create the token. Try again.";
}

export function CreateTokenForm({
  isPending,
  error,
  autoFocus,
  onCreate,
}: CreateTokenFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TokenFormValues>({ defaultValues: { name: "" } });

  const nameError = errors.name?.message ?? null;

  const handleValidSubmit = (values: TokenFormValues) =>
    onCreate(values.name.trim());

  return (
    <form
      noValidate
      onSubmit={handleSubmit(handleValidSubmit)}
      className="flex flex-col gap-2"
    >
      <Label htmlFor={NAME_INPUT_ID} className="text-xs">
        Token name
      </Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id={NAME_INPUT_ID}
          placeholder="e.g. Claude Code on my laptop"
          autoComplete="off"
          autoFocus={autoFocus}
          disabled={isPending}
          aria-invalid={nameError !== null}
          aria-describedby={nameError === null ? undefined : NAME_ERROR_ID}
          className="h-8 min-w-48 flex-1 text-xs md:text-xs"
          {...register("name", {
            validate: (value) => validateTokenName(value) ?? true,
          })}
        />
        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="bg-brand text-xs text-on-brand hover:bg-brand/90"
        >
          {isPending && (
            <Loader2
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
          )}
          {isPending ? "Creating..." : "Create token"}
        </Button>
      </div>
      {nameError !== null && (
        <p id={NAME_ERROR_ID} className="text-2xs text-destructive">
          {nameError}
        </p>
      )}
      {error !== null && (
        <Alert variant="destructive" className="py-2 text-xs">
          {describeCreateError(error)}
        </Alert>
      )}
    </form>
  );
}
