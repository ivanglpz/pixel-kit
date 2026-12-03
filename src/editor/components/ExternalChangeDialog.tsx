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
import { useRef, type RefObject } from "react";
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

type PendingChoice = ExternalChangeDialogState["pendingChoice"];
type FailedChoice = ExternalChangeDialogState["failedChoice"];

interface ExternalChangeNoticesProps {
  readonly projectName: ExternalChangeDialogState["projectName"];
  readonly failedChoice: FailedChoice;
}

interface ExternalChangeFooterProps {
  readonly pendingChoice: PendingChoice;
  readonly onKeepMine: ExternalChangeDialogState["onKeepMine"];
  readonly onLoadNew: ExternalChangeDialogState["onLoadNew"];
  readonly loadNewRef: RefObject<HTMLButtonElement | null>;
}

function preventDismiss(event: Event) {
  event.preventDefault();
}

function ExternalChangeNotices({
  projectName,
  failedChoice,
}: ExternalChangeNoticesProps) {
  const t = useTranslations("editor.externalChange");
  const description =
    projectName === null
      ? t("description")
      : t("descriptionNamed", { name: projectName });

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle className="text-base">{t("title")}</AlertDialogTitle>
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
    </>
  );
}

function ExternalChangeFooter({
  pendingChoice,
  onKeepMine,
  onLoadNew,
  loadNewRef,
}: ExternalChangeFooterProps) {
  const t = useTranslations("editor.externalChange");

  const isPending = pendingChoice !== null;
  const isKeeping = pendingChoice === "keep-mine";
  const isLoading = pendingChoice === "load-new";

  return (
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
  );
}

export function ExternalChangeDialog({
  isOpen,
  projectName,
  pendingChoice,
  failedChoice,
  onKeepMine,
  onLoadNew,
}: Readonly<ExternalChangeDialogState>) {
  const loadNewRef = useRef<HTMLButtonElement>(null);

  const handleOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    loadNewRef.current?.focus();
  };

  return (
    <AlertDialog open={isOpen}>
      <AlertDialogContent
        className="border-edge bg-panel text-text"
        onOpenAutoFocus={handleOpenAutoFocus}
        onEscapeKeyDown={preventDismiss}
      >
        <ExternalChangeNotices
          projectName={projectName}
          failedChoice={failedChoice}
        />
        <ExternalChangeFooter
          pendingChoice={pendingChoice}
          onKeepMine={onKeepMine}
          onLoadNew={onLoadNew}
          loadNewRef={loadNewRef}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}
