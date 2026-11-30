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
import type { ExternalChangeDialogState } from "@/editor/hooks/project/useExternalChanges";
import { useTranslations } from "next-intl";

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
  const t = useTranslations("editor.externalChange");
  const loadNewRef = useRef<HTMLButtonElement>(null);

  const isPending = pendingChoice !== null;
  const isKeeping = pendingChoice === "keep-mine";
  const isLoading = pendingChoice === "load-new";
  const description =
    projectName === null
      ? t("description")
      : t("descriptionNamed", { name: projectName });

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
            {t("title")}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {description}
          </AlertDialogDescription>
          <p className="text-2xs text-subtle">{t("hint")}</p>
        </AlertDialogHeader>
        {failedChoice !== null && (
          <Alert variant="destructive" className="py-2 text-xs">
            {t(`failed.${failedChoice}`)}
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
            {isKeeping ? t("saving") : t("keepMine")}
          </Button>
          <Button
            ref={loadNewRef}
            type="button"
            disabled={isPending}
            onClick={onLoadNew}
            className="bg-brand text-on-brand hover:bg-brand/90"
          >
            <PendingIcon isPending={isLoading} />
            {isLoading ? t("loading") : t("loadNew")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
