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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateProject } from "@/features/projects";
import { useOrganizations } from "@/features/organizations";
import { canManageProjects } from "@/domain/organization-permissions";
import { ChevronDown, Loader2 } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";

const PROJECT_NAME_MAX_LENGTH = 100;

interface CreateProjectDialogProps {
  readonly open: boolean;
  readonly defaultOrganizationId: string | null;
  readonly onOpenChange: (open: boolean) => void;
}

type ManageableOrganization = NonNullable<
  ReturnType<typeof useOrganizations>["data"]
>[number];

function OrganizationsLoading() {
  const t = useTranslations("dashboard.createProject");
  return (
    <div role="status" className="flex items-center gap-2 text-xs text-subtle">
      <Loader2
        aria-hidden="true"
        className="size-3.5 animate-spin motion-reduce:animate-none"
      />
      {t("loadingOrganizations")}
    </div>
  );
}

function OrganizationsError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("dashboard.createProject");
  return (
    <Alert
      variant="destructive"
      className="flex items-center justify-between gap-3"
    >
      <span>{t("organizationsError")}</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs text-text"
        onClick={onRetry}
      >
        {t("tryAgain")}
      </Button>
    </Alert>
  );
}

function OrganizationPickerTrigger({ name }: { readonly name: string }) {
  const t = useTranslations("dashboard.createProject");
  return (
    <DropdownMenuTrigger asChild>
      <Button
        type="button"
        variant="outline"
        className="justify-between text-xs"
        aria-label={t("organization")}
      >
        <span className="truncate">{name}</span>
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </Button>
    </DropdownMenuTrigger>
  );
}

function OrganizationPicker({
  organization,
  options,
  onSelect,
}: {
  readonly organization: ManageableOrganization;
  readonly options: readonly ManageableOrganization[];
  readonly onSelect: (organizationId: string) => void;
}) {
  const t = useTranslations("dashboard.createProject");
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-xs">{t("organization")}</Label>
      <DropdownMenu>
        <OrganizationPickerTrigger name={organization.name} />
        <DropdownMenuContent
          align="start"
          className="w-(--radix-dropdown-menu-trigger-width)"
        >
          <DropdownMenuRadioGroup
            value={organization._id}
            onValueChange={onSelect}
          >
            {options.map((candidate) => (
              <DropdownMenuRadioItem
                key={candidate._id}
                value={candidate._id}
                className="text-xs"
              >
                {candidate.name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function CreateProjectFooter({
  isSubmitting,
  canSubmit,
  onCancel,
}: {
  readonly isSubmitting: boolean;
  readonly canSubmit: boolean;
  readonly onCancel: () => void;
}) {
  const t = useTranslations("dashboard.createProject");
  return (
    <DialogFooter>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs"
        disabled={isSubmitting}
        onClick={onCancel}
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

function ProjectNameField({
  name,
  onNameChange,
}: {
  readonly name: string;
  readonly onNameChange: (name: string) => void;
}) {
  const t = useTranslations("dashboard.createProject");
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    onNameChange(event.target.value);
  const handleFocus = (event: React.FocusEvent<HTMLInputElement>) =>
    event.currentTarget.select();

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="create-project-name" className="text-xs">
        {t("name")}
      </Label>
      <Input
        id="create-project-name"
        value={name}
        autoFocus
        maxLength={PROJECT_NAME_MAX_LENGTH}
        autoComplete="off"
        onChange={handleChange}
        onFocus={handleFocus}
      />
    </div>
  );
}

interface CreateProjectFieldsProps {
  readonly organization: ManageableOrganization;
  readonly options: readonly ManageableOrganization[];
  readonly name: string;
  readonly isError: boolean;
  readonly isSubmitting: boolean;
  readonly canSubmit: boolean;
  readonly onNameChange: (name: string) => void;
  readonly onSelectOrganization: (organizationId: string) => void;
  readonly onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  readonly onCancel: () => void;
}

function CreateProjectFields({
  organization,
  options,
  name,
  isError,
  isSubmitting,
  canSubmit,
  onNameChange,
  onSelectOrganization,
  onSubmit,
  onCancel,
}: CreateProjectFieldsProps) {
  const t = useTranslations("dashboard.createProject");
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <ProjectNameField name={name} onNameChange={onNameChange} />
      {options.length > 1 && (
        <OrganizationPicker
          organization={organization}
          options={options}
          onSelect={onSelectOrganization}
        />
      )}
      {isError && (
        <Alert variant="destructive" className="py-2 text-xs">
          {t("error")}
        </Alert>
      )}
      <CreateProjectFooter
        isSubmitting={isSubmitting}
        canSubmit={canSubmit}
        onCancel={onCancel}
      />
    </form>
  );
}

function listManageable(
  organizations: readonly ManageableOrganization[],
): readonly ManageableOrganization[] {
  return organizations.filter((organization) =>
    canManageProjects(organization.role),
  );
}

function pickOrganization(
  options: readonly ManageableOrganization[],
  selectedId: string | null,
): ManageableOrganization | null {
  const selected = options.find((candidate) => candidate._id === selectedId);
  return selected ?? options[0] ?? null;
}

function useCreateProjectForm(defaultOrganizationId: string | null) {
  const t = useTranslations("dashboard.createProject");
  const organizations = useOrganizations();
  const createProject = useCreateProject();

  const [name, setName] = useState(() => t("defaultName"));
  const [selectedOrganizationId, setSelectedOrganizationId] = useState(
    defaultOrganizationId,
  );

  const manageableOrganizations = listManageable(organizations.data ?? []);
  const organization = pickOrganization(
    manageableOrganizations,
    selectedOrganizationId,
  );
  const isSubmitting = createProject.isPending || createProject.isSuccess;
  const canSubmit =
    name.trim() !== "" && organization !== null && !isSubmitting;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    createProject.mutate({ name: name.trim(), organization: organization._id });
  };

  return {
    organizations,
    retryOrganizations: () => organizations.refetch(),
    manageableOrganizations,
    organization,
    name,
    isError: createProject.isError,
    isSubmitting,
    canSubmit,
    setName,
    setSelectedOrganizationId,
    handleSubmit,
  };
}

function CreateProjectHeader() {
  const t = useTranslations("dashboard.createProject");
  return (
    <DialogHeader>
      <DialogTitle>{t("title")}</DialogTitle>
      <DialogDescription>{t("description")}</DialogDescription>
    </DialogHeader>
  );
}

function OrganizationsStatus({
  isPending,
  isError,
  isSuccess,
  hasOrganization,
  onRetry,
}: {
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly isSuccess: boolean;
  readonly hasOrganization: boolean;
  readonly onRetry: () => void;
}) {
  const t = useTranslations("dashboard.createProject");

  return (
    <>
      {isPending && <OrganizationsLoading />}
      {isError && <OrganizationsError onRetry={onRetry} />}
      {isSuccess && !hasOrganization && (
        <p className="text-xs text-subtle">{t("noPermission")}</p>
      )}
    </>
  );
}

function keepOpenOnOutsidePointer(event: Event) {
  event.preventDefault();
}

function CreateProjectForm({
  defaultOrganizationId,
  onCancel,
}: {
  readonly defaultOrganizationId: string | null;
  readonly onCancel: () => void;
}) {
  const form = useCreateProjectForm(defaultOrganizationId);
  const { organization } = form;

  return (
    <DialogContent
      className="max-w-sm gap-5 sm:max-w-sm"
      onPointerDownOutside={keepOpenOnOutsidePointer}
    >
      <CreateProjectHeader />
      <OrganizationsStatus
        isPending={form.organizations.isPending}
        isError={form.organizations.isError}
        isSuccess={form.organizations.isSuccess}
        hasOrganization={organization !== null}
        onRetry={form.retryOrganizations}
      />
      {organization !== null && (
        <CreateProjectFields
          organization={organization}
          options={form.manageableOrganizations}
          name={form.name}
          isError={form.isError}
          isSubmitting={form.isSubmitting}
          canSubmit={form.canSubmit}
          onNameChange={form.setName}
          onSelectOrganization={form.setSelectedOrganizationId}
          onSubmit={form.handleSubmit}
          onCancel={onCancel}
        />
      )}
    </DialogContent>
  );
}

export function CreateProjectDialog({
  open,
  defaultOrganizationId,
  onOpenChange,
}: CreateProjectDialogProps) {
  const handleCancel = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <CreateProjectForm
          defaultOrganizationId={defaultOrganizationId}
          onCancel={handleCancel}
        />
      )}
    </Dialog>
  );
}
