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
import { useCreateProject } from "@/hooks/useProjectMutations";
import { useOrganizations } from "@/hooks/useOrganizations";
import { canManageProjects } from "@/utils/organizationPermissions";
import { ChevronDown, Loader2 } from "lucide-react";
import { useState } from "react";

const DEFAULT_PROJECT_NAME = "Untitled";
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
  const organizations = useOrganizations();
  const createProject = useCreateProject();

  const [name, setName] = useState(DEFAULT_PROJECT_NAME);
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

  return (
    <DialogContent className="max-w-sm gap-5 sm:max-w-sm">
      <DialogHeader>
        <DialogTitle>New project</DialogTitle>
        <DialogDescription>
          Name your project. You can change it later.
        </DialogDescription>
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
          Loading organizations
        </div>
      )}
      {organizations.isError && (
        <Alert
          variant="destructive"
          className="flex items-center justify-between gap-3"
        >
          <span>We couldn&apos;t load your organizations.</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs text-text"
            onClick={() => organizations.refetch()}
          >
            Try again
          </Button>
        </Alert>
      )}
      {organizations.isSuccess && organization === null && (
        <p className="text-xs text-subtle">
          You don&apos;t have permission to create projects.
        </p>
      )}
      {organization !== null && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="create-project-name" className="text-xs">
              Name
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
              <Label className="text-xs">Organization</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="justify-between text-xs"
                    aria-label="Organization"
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
              We couldn&apos;t create the project. Try again.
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
              Cancel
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
              {isSubmitting ? "Creating..." : "Create project"}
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
