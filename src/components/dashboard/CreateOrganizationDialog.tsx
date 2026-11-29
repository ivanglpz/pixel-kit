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
import { useCreateOrganization } from "@/hooks/useOrganizationMutations";
import {
  ORGANIZATION_NAME_MAX_LENGTH,
  validateOrganizationName,
} from "@/utils/organizations";
import { Loader2 } from "lucide-react";
import { useState } from "react";

const NAME_INPUT_ID = "create-organization-name";
const NAME_ERROR_ID = "create-organization-name-error";

interface CreateOrganizationDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

function CreateOrganizationForm({ onClose }: { readonly onClose: () => void }) {
  const createOrganization = useCreateOrganization();

  const [name, setName] = useState("");

  const validation = validateOrganizationName(name);
  const isSubmitting =
    createOrganization.isPending || createOrganization.isSuccess;
  const canSubmit = validation.kind === "valid" && !isSubmitting;
  const isNameRejected = createOrganization.errorKind === "invalid-name";

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    setName(event.target.value);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    createOrganization.create(validation.name, { onSuccess: onClose });
  };

  return (
    <DialogContent className="max-w-sm gap-5 sm:max-w-sm">
      <DialogHeader>
        <DialogTitle>New organization</DialogTitle>
        <DialogDescription>
          Organizations group your projects and the people you work with.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor={NAME_INPUT_ID} className="text-xs">
            Name
          </Label>
          <Input
            id={NAME_INPUT_ID}
            value={name}
            autoFocus
            autoComplete="off"
            placeholder="Acme Inc."
            maxLength={ORGANIZATION_NAME_MAX_LENGTH}
            disabled={isSubmitting}
            aria-invalid={isNameRejected}
            aria-describedby={isNameRejected ? NAME_ERROR_ID : undefined}
            onChange={handleNameChange}
          />
          {isNameRejected && (
            <p id={NAME_ERROR_ID} className="text-xs text-destructive">
              Enter a name between 1 and {ORGANIZATION_NAME_MAX_LENGTH}{" "}
              characters.
            </p>
          )}
        </div>
        {createOrganization.errorKind === "failed" && (
          <Alert variant="destructive" className="py-2 text-xs">
            We couldn&apos;t create the organization. Try again.
          </Alert>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            disabled={isSubmitting}
            onClick={onClose}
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
            {isSubmitting ? "Creating..." : "Create organization"}
          </Button>
        </DialogFooter>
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
