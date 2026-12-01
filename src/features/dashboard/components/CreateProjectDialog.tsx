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

function CreateProjectForm({
  defaultOrganizationId,
  onCancel,
}: {
  readonly defaultOrganizationId: string | null;
  readonly onCancel: () => void;
}) {
  const t = useTranslations("dashboard.createProject");
  const organizations = useOrganizations();
  const createProject = useCreateProject();

  const [name, setName] = useState(() => t("defaultName"));
  const [selectedOrganizationId, setSelectedOrganizationId] = useState(
    defaultOrganizationId,
  );

  const manageableOrganizations = (organizations.data ?? []).filter(
    (organization) => canManageProjects(organization.role),
  );
  const organization =
    manageableOrganizations.find(
      (candidate) => candidate._id === selectedOrganizationId,
    ) ??
    manageableOrganizations[0] ??
    null;
  const isSubmitting = createProject.isPending || createProject.isSuccess;
  const canSubmit =
    name.trim() !== "" && organization !== null && !isSubmitting;

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    setName(event.target.value);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    createProject.mutate({ name: name.trim(), organization: organization._id });
  };

  const handleNameFocus = (event: React.FocusEvent<HTMLInputElement>) =>
    event.currentTarget.select();

  const keepOpenOnOutsidePointer = (event: Event) => event.preventDefault();

  return (
    <DialogContent
      className="max-w-sm gap-5 sm:max-w-sm"
      onPointerDownOutside={keepOpenOnOutsidePointer}
    >
      <DialogHeader>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
      </DialogHeader>
      {organizations.isPending && (
        <div
          role="status"
          className="flex items-center gap-2 text-xs text-subtle"
        >
          <Loader2
            aria-hidden="true"
            className="size-3.5 animate-spin motion-reduce:animate-none"
          />
          {t("loadingOrganizations")}
        </div>
      )}
      {organizations.isError && (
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
            onClick={() => organizations.refetch()}
          >
            {t("tryAgain")}
          </Button>
        </Alert>
      )}
      {organizations.isSuccess && organization === null && (
        <p className="text-xs text-subtle">{t("noPermission")}</p>
      )}
      {organization !== null && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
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
              onChange={handleNameChange}
              onFocus={handleNameFocus}
            />
          </div>
          {manageableOrganizations.length > 1 && (
            <div className="flex flex-col gap-2">
              <Label className="text-xs">{t("organization")}</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="justify-between text-xs"
                    aria-label={t("organization")}
                  >
                    <span className="truncate">{organization.name}</span>
                    <ChevronDown aria-hidden="true" className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="w-(--radix-dropdown-menu-trigger-width)"
                >
                  <DropdownMenuRadioGroup
                    value={organization._id}
                    onValueChange={setSelectedOrganizationId}
                  >
                    {manageableOrganizations.map((candidate) => (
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
          )}
          {createProject.isError && (
            <Alert variant="destructive" className="py-2 text-xs">
              {t("error")}
            </Alert>
          )}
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
        </form>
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
