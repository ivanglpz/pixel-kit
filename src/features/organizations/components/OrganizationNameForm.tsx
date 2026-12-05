import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRenameOrganization } from "@/features/organizations/hooks/useOrganizationMutations";
import {
  ORGANIZATION_NAME_MAX_LENGTH,
  validateOrganizationName,
} from "@/domain/organizations";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

interface OrganizationNameFormProps {
  readonly organizationId: string;
  readonly name: string;
  readonly canManage: boolean;
}

function useOrganizationNameDraft(organizationId: string, name: string) {
  const rename = useRenameOrganization(organizationId);
  const [draft, setDraft] = useState(name);
  const validation = validateOrganizationName(draft);
  const isDirty = draft.trim() !== name;
  const isInvalid = validation.kind === "invalid";

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    rename.reset();
    setDraft(event.target.value);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (validation.kind === "invalid" || !isDirty || rename.isPending) return;
    rename.rename(validation.name);
  };

  return {
    draft,
    isDirty,
    isInvalid,
    canSave: isDirty && !isInvalid && !rename.isPending,
    isPending: rename.isPending,
    errorKind: rename.errorKind,
    handleChange,
    handleSubmit,
  };
}

type NameDraft = ReturnType<typeof useOrganizationNameDraft>;

interface NameFieldProps {
  readonly draft: string;
  readonly showError: boolean;
  readonly isDisabled: boolean;
  readonly onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

function NameField({ draft, showError, isDisabled, onChange }: NameFieldProps) {
  const t = useTranslations("organizationSettings");
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-xs">
        {t("nameLabel")}
      </Label>
      <Input
        id={id}
        value={draft}
        maxLength={ORGANIZATION_NAME_MAX_LENGTH}
        disabled={isDisabled}
        autoComplete="off"
        aria-invalid={showError}
        aria-describedby={errorId}
        onChange={onChange}
        className="h-9 text-xs md:text-xs"
      />
      <p className="text-xs text-subtle">{t("nameHint")}</p>
      {showError && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {t("nameError", { max: ORGANIZATION_NAME_MAX_LENGTH })}
        </p>
      )}
    </div>
  );
}

function RenameError({
  errorKind,
}: {
  readonly errorKind: NameDraft["errorKind"];
}) {
  const t = useTranslations("organizationSettings");
  if (errorKind === null) return null;
  return (
    <Alert variant="destructive" className="text-xs">
      <span>
        {errorKind === "invalid-name"
          ? t("nameError", { max: ORGANIZATION_NAME_MAX_LENGTH })
          : t("renameFailed")}
      </span>
    </Alert>
  );
}

export function OrganizationNameForm({
  organizationId,
  name,
  canManage,
}: OrganizationNameFormProps) {
  const t = useTranslations("organizationSettings");
  const form = useOrganizationNameDraft(organizationId, name);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit}
      className="flex max-w-xl flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">{t("generalSection")}</h2>
        <p className="text-xs text-subtle">{t("generalSectionDescription")}</p>
      </div>
      <NameField
        draft={form.draft}
        showError={form.isInvalid && form.isDirty}
        isDisabled={!canManage || form.isPending}
        onChange={form.handleChange}
      />
      <RenameError errorKind={form.errorKind} />
      {canManage && (
        <Button
          type="submit"
          size="sm"
          disabled={!form.canSave}
          className="self-start bg-brand text-xs text-on-brand hover:bg-brand/90"
        >
          {form.isPending ? t("saving") : t("save")}
        </Button>
      )}
    </form>
  );
}
