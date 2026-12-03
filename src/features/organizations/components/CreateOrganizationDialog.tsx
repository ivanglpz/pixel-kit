import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateOrganization } from "@/features/organizations/hooks/useOrganizationMutations";
import {
  ORGANIZATION_NAME_MAX_LENGTH,
  validateOrganizationName,
} from "@/domain/organizations";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";

const NAME_INPUT_ID = "create-organization-name";
const NAME_ERROR_ID = "create-organization-name-error";

interface CreateOrganizationDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

function useCreateOrganizationForm(onClose: () => void) {
  const createOrganization = useCreateOrganization();
  const [name, setName] = useState("");

  const validation = validateOrganizationName(name);
  const isSubmitting =
    createOrganization.isPending || createOrganization.isSuccess;
  const canSubmit = validation.kind === "valid" && !isSubmitting;

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    setName(event.target.value);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    createOrganization.create(validation.name, { onSuccess: onClose });
  };

  return {
    name,
    isSubmitting,
    canSubmit,
    errorKind: createOrganization.errorKind,
    handleNameChange,
    handleSubmit,
  };
}

type CreateOrganizationErrorKind = ReturnType<
  typeof useCreateOrganizationForm
>["errorKind"];

interface CreateOrganizationFieldsProps {
  readonly name: string;
  readonly isSubmitting: boolean;
  readonly errorKind: CreateOrganizationErrorKind;
  readonly onNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

function CreateOrganizationFields({
  name,
  isSubmitting,
  errorKind,
  onNameChange,
}: CreateOrganizationFieldsProps) {
  const t = useTranslations("dashboard.createOrganization");
  const isNameRejected = errorKind === "invalid-name";

  return (
    <>
      <div className="flex flex-col gap-2">
        <Label htmlFor={NAME_INPUT_ID} className="text-xs">
          {t("name")}
        </Label>
        <Input
          id={NAME_INPUT_ID}
          value={name}
          autoFocus
          autoComplete="off"
          placeholder={t("namePlaceholder")}
          maxLength={ORGANIZATION_NAME_MAX_LENGTH}
          disabled={isSubmitting}
          aria-invalid={isNameRejected}
          aria-describedby={isNameRejected ? NAME_ERROR_ID : undefined}
          onChange={onNameChange}
        />
        {isNameRejected && (
          <p id={NAME_ERROR_ID} className="text-xs text-destructive">
            {t("nameError", { max: ORGANIZATION_NAME_MAX_LENGTH })}
          </p>
        )}
      </div>
      {errorKind === "failed" && (
        <Alert variant="destructive" className="py-2 text-xs">
          {t("error")}
        </Alert>
      )}
    </>
  );
}

interface CreateOrganizationFooterProps {
  readonly isSubmitting: boolean;
  readonly canSubmit: boolean;
  readonly onClose: () => void;
}

function CreateOrganizationFooter({
  isSubmitting,
  canSubmit,
  onClose,
}: CreateOrganizationFooterProps) {
  const t = useTranslations("dashboard.createOrganization");
  return (
    <DialogFooter>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs"
        disabled={isSubmitting}
        onClick={onClose}
      >
        {t("cancel")}
      </Button>
      <Button
        type="submit"
        size="sm"
        className="bg-brand text-xs text-on-brand hover:bg-brand/90"
        disabled={!canSubmit}
      >
        {isSubmitting && (
          <Loader2
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        )}
        {isSubmitting ? t("creating") : t("submit")}
      </Button>
    </DialogFooter>
  );
}

function CreateOrganizationForm({ onClose }: { readonly onClose: () => void }) {
  const t = useTranslations("dashboard.createOrganization");
  const form = useCreateOrganizationForm(onClose);

  return (
    <DialogContent className="max-w-sm gap-5 sm:max-w-sm">
      <DialogHeader>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
      </DialogHeader>
      <form onSubmit={form.handleSubmit} className="flex flex-col gap-5">
        <CreateOrganizationFields
          name={form.name}
          isSubmitting={form.isSubmitting}
          errorKind={form.errorKind}
          onNameChange={form.handleNameChange}
        />
        <CreateOrganizationFooter
          isSubmitting={form.isSubmitting}
          canSubmit={form.canSubmit}
          onClose={onClose}
        />
      </form>
    </DialogContent>
  );
}

export function CreateOrganizationDialog({
  open,
  onOpenChange,
}: CreateOrganizationDialogProps) {
  const handleClose = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <CreateOrganizationForm onClose={handleClose} />}
    </Dialog>
  );
}
