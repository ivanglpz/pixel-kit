import { Alert } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useRef } from "react";
import type {
  ExternalChangeChoice,
  ExternalChangeDialogState,
} from "../hooks/useExternalChanges";

const FAILURE_TEXT: Readonly<Record<ExternalChangeChoice, string>> = {
  "keep-mine": "save your version",
  "load-new": "load the new version",
};

function PendingIcon({ isPending }: { readonly isPending: boolean }) {
  if (!isPending) return null;
  return (
    <Loader2
      aria-hidden="true"
      className="animate-spin motion-reduce:animate-none"
    />
  );
}

export function ExternalChangeDialog({
  isOpen,
  projectName,
  pendingChoice,
  failedChoice,
  onKeepMine,
  onLoadNew,
}: ExternalChangeDialogState) {
  const loadNewRef = useRef<HTMLButtonElement>(null);

  const isPending = pendingChoice !== null;
  const isKeeping = pendingChoice === "keep-mine";
  const isLoading = pendingChoice === "load-new";
  const subject = projectName === null ? "this project" : `"${projectName}"`;

  const handleOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    loadNewRef.current?.focus();
  };

  const preventDismiss = (event: Event) => {
    event.preventDefault();
  };

  return (
    <AlertDialog open={isOpen}>
      <AlertDialogContent
        className="border-edge bg-panel text-text"
        onOpenAutoFocus={handleOpenAutoFocus}
        onEscapeKeyDown={preventDismiss}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">
            This project changed outside the editor
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            Someone else, or an AI tool connected to pixel-kit, edited {subject}
            . You have unsaved changes here. Choose which version to keep.
          </AlertDialogDescription>
          <p className="text-2xs text-subtle">
            Loading the new version discards your unsaved changes. Keeping yours
            replaces the other changes.
          </p>
        </AlertDialogHeader>
        {failedChoice !== null && (
          <Alert variant="destructive" className="py-2 text-xs">
            We couldn&apos;t {FAILURE_TEXT[failedChoice]}. Try again.
          </Alert>
        )}
        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={onKeepMine}
          >
            <PendingIcon isPending={isKeeping} />
            {isKeeping ? "Saving..." : "Keep mine"}
          </Button>
          <Button
            ref={loadNewRef}
            type="button"
            disabled={isPending}
            onClick={onLoadNew}
            className="bg-brand text-on-brand hover:bg-brand/90"
          >
            <PendingIcon isPending={isLoading} />
            {isLoading ? "Loading..." : "Load new version"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
