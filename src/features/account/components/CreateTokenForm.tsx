import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CreateTokenError } from "@/features/account/hooks/useAccessTokenMutations";
import {
  ACCESS_TOKEN_NAME_MAX_LENGTH,
  checkTokenName,
} from "@/domain/access-tokens";
import { Loader2 } from "lucide-react";
import { useForm, type UseFormRegister } from "react-hook-form";
import { useTranslations } from "next-intl";

interface TokenFormValues {
  readonly name: string;
}

interface CreateTokenFormProps {
  readonly isPending: boolean;
  readonly error: CreateTokenError | null;
  readonly autoFocus: boolean;
  readonly onCreate: (name: string) => void;
}

const NAME_INPUT_ID = "access-token-name";
const NAME_ERROR_ID = `${NAME_INPUT_ID}-error`;

interface TokenNameRowProps {
  readonly register: UseFormRegister<TokenFormValues>;
  readonly isPending: boolean;
  readonly autoFocus: boolean;
  readonly nameError: string | null;
}

function CreateTokenSubmit({ isPending }: { readonly isPending: boolean }) {
  const t = useTranslations("settings.tokens");
  return (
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
      {isPending ? t("creating") : t("create")}
    </Button>
  );
}

function TokenNameRow({
  register,
  isPending,
  autoFocus,
  nameError,
}: TokenNameRowProps) {
  const t = useTranslations("settings.tokens");
  return (
    <div className="flex flex-wrap gap-2">
      <Input
        id={NAME_INPUT_ID}
        placeholder={t("namePlaceholder")}
        autoComplete="off"
        autoFocus={autoFocus}
        disabled={isPending}
        aria-invalid={nameError !== null}
        aria-describedby={nameError === null ? undefined : NAME_ERROR_ID}
        className="h-8 min-w-48 flex-1 text-xs md:text-xs"
        {...register("name", {
          validate: (value) => {
            const issue = checkTokenName(value);
            return issue === null
              ? true
              : t(issue, { max: ACCESS_TOKEN_NAME_MAX_LENGTH });
          },
        })}
      />
      <CreateTokenSubmit isPending={isPending} />
    </div>
  );
}

function CreateTokenAlert({ error }: { readonly error: CreateTokenError }) {
  const t = useTranslations("settings.tokens");
  return (
    <Alert variant="destructive" className="py-2 text-xs">
      {error.kind === "limit-reached"
        ? t("limitReached", { limit: error.limit })
        : t("createError")}
    </Alert>
  );
}

export function CreateTokenForm({
  isPending,
  error,
  autoFocus,
  onCreate,
}: CreateTokenFormProps) {
  const t = useTranslations("settings.tokens");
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
        {t("nameLabel")}
      </Label>
      <TokenNameRow
        register={register}
        isPending={isPending}
        autoFocus={autoFocus}
        nameError={nameError}
      />
      {nameError !== null && (
        <p id={NAME_ERROR_ID} className="text-2xs text-destructive">
          {nameError}
        </p>
      )}
      {error !== null && <CreateTokenAlert error={error} />}
    </form>
  );
}
