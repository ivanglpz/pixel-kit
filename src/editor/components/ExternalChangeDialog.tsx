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

interface ChoiceButtonsProps
  extends Pick<
    ExternalChangeDialogState,
    "pendingChoice" | "onKeepMine" | "onLoadNew"
  > {
  readonly loadNewRef: RefObject<HTMLButtonElement | null>;
}

function ChoiceButtons({
  pendingChoice,
  loadNewRef,
  onKeepMine,
  onLoadNew,
}: ChoiceButtonsProps) {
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

type ExternalChangeHeaderProps = Pick<
  ExternalChangeDialogState,
  "projectName" | "failedChoice"
>;

function ExternalChangeHeader({
  projectName,
  failedChoice,
}: ExternalChangeHeaderProps) {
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

export function ExternalChangeDialog(props: ExternalChangeDialogState) {
  const loadNewRef = useRef<HTMLButtonElement>(null);

  const handleOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    loadNewRef.current?.focus();
  };

  const preventDismiss = (event: Event) => {
    event.preventDefault();
  };

  return (
    <AlertDialog open={props.isOpen}>
      <AlertDialogContent
        className="border-edge bg-panel text-text"
        onOpenAutoFocus={handleOpenAutoFocus}
        onEscapeKeyDown={preventDismiss}
      >
        <ExternalChangeHeader
          projectName={props.projectName}
          failedChoice={props.failedChoice}
        />
        <ChoiceButtons
          pendingChoice={props.pendingChoice}
          loadNewRef={loadNewRef}
          onKeepMine={props.onKeepMine}
          onLoadNew={props.onLoadNew}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}
