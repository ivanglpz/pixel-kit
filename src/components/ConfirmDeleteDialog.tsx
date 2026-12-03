import { Alert } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface ConfirmDeleteDialogProps {
  readonly isOpen: boolean;
  readonly title: string;
  readonly description: string;
  readonly errorMessage: string;
  readonly cancelLabel: string;
  readonly submitLabel: string;
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly onConfirm: () => void;
  readonly onDismiss: () => void;
}

interface DeleteFooterProps {
  readonly cancelLabel: string;
  readonly submitLabel: string;
  readonly isPending: boolean;
  readonly onConfirm: () => void;
}

function DeleteFooter({
  cancelLabel,
  submitLabel,
  isPending,
  onConfirm,
}: DeleteFooterProps) {
  return (
    <AlertDialogFooter>
      <AlertDialogCancel disabled={isPending}>{cancelLabel}</AlertDialogCancel>
      <Button
        type="button"
        variant="destructive"
        disabled={isPending}
        onClick={onConfirm}
      >
        {isPending && (
          <Loader2
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        )}
        {submitLabel}
      </Button>
    </AlertDialogFooter>
  );
}

export function ConfirmDeleteDialog({
  isOpen,
  title,
  description,
  errorMessage,
  cancelLabel,
  submitLabel,
  isPending,
  isError,
  onConfirm,
  onDismiss,
}: ConfirmDeleteDialogProps) {
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || isPending) return;
    onDismiss();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            {errorMessage}
          </Alert>
        )}
        <DeleteFooter
          cancelLabel={cancelLabel}
          submitLabel={submitLabel}
          isPending={isPending}
          onConfirm={onConfirm}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}
