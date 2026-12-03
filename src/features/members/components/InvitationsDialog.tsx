import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useAcceptInvitation,
  useDeclineInvitation,
} from "@/features/members/hooks/useInvitationMutations";
import { usePendingInvitations } from "@/features/members/hooks/usePendingInvitations";
import type { PendingInvitation } from "@/domain/invitations";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface InvitationsDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

interface InvitationActionsProps {
  readonly isBusy: boolean;
  readonly isDeclining: boolean;
  readonly isAccepting: boolean;
  readonly onDecline: () => void;
  readonly onAccept: () => void;
}

function SpinnerLabel({
  isActive,
  active,
  idle,
}: {
  readonly isActive: boolean;
  readonly active: string;
  readonly idle: string;
}) {
  return (
    <>
      {isActive && (
        <Loader2
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      )}
      {isActive ? active : idle}
    </>
  );
}

function InvitationActions({
  isBusy,
  isDeclining,
  isAccepting,
  onDecline,
  onAccept,
}: InvitationActionsProps) {
  const t = useTranslations("members.invitations");
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs"
        disabled={isBusy}
        onClick={onDecline}
      >
        <SpinnerLabel
          isActive={isDeclining}
          active={t("declining")}
          idle={t("decline")}
        />
      </Button>
      <Button
        type="button"
        size="sm"
        className="bg-brand text-xs text-on-brand hover:bg-brand/90"
        disabled={isBusy}
        onClick={onAccept}
      >
        <SpinnerLabel
          isActive={isAccepting}
          active={t("accepting")}
          idle={t("accept")}
        />
      </Button>
    </>
  );
}

function InvitationSummary({
  invitation,
}: {
  readonly invitation: PendingInvitation;
}) {
  const t = useTranslations("members.invitations");
  const tRoles = useTranslations("members.roles");
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <span
        className="truncate text-xs font-medium"
        title={invitation.organization.name}
      >
        {invitation.organization.name}
      </span>
      <span className="truncate text-2xs text-subtle">
        {t("invitedYou", {
          name: invitation.invitedByName,
          role: tRoles(invitation.role),
        })}
      </span>
    </div>
  );
}

function useInvitationDecision(
  invitation: PendingInvitation,
  onEmptied: () => void,
) {
  const accept = useAcceptInvitation(onEmptied);
  const decline = useDeclineInvitation(onEmptied);

  const handleAccept = () => {
    decline.reset();
    accept.mutate(invitation);
  };
  const handleDecline = () => {
    accept.reset();
    decline.mutate(invitation);
  };

  return {
    isAccepting: accept.isPending,
    isDeclining: decline.isPending,
    isBusy: accept.isPending || decline.isPending,
    hasFailed: accept.isError || decline.isError,
    handleAccept,
    handleDecline,
  };
}

function InvitationRow({
  invitation,
  onEmptied,
}: {
  readonly invitation: PendingInvitation;
  readonly onEmptied: () => void;
}) {
  const t = useTranslations("members.invitations");
  const decision = useInvitationDecision(invitation, onEmptied);

  return (
    <li className="flex flex-col gap-1 border-b border-edge py-3 last:border-b-0">
      <div className="flex items-center gap-3">
        <InvitationSummary invitation={invitation} />
        <InvitationActions
          isBusy={decision.isBusy}
          isDeclining={decision.isDeclining}
          isAccepting={decision.isAccepting}
          onDecline={decision.handleDecline}
          onAccept={decision.handleAccept}
        />
      </div>
      {decision.hasFailed && (
        <p role="alert" className="text-2xs text-destructive">
          {t("updateError")}
        </p>
      )}
    </li>
  );
}

function InvitationsLoadError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("members.invitations");
  return (
    <Alert
      variant="destructive"
      className="flex items-center justify-between gap-3"
    >
      <span>{t("loadError")}</span>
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

function InvitationsLoading() {
  const t = useTranslations("members.invitations");
  return (
    <div role="status" className="flex items-center gap-2 text-xs text-subtle">
      <Loader2
        aria-hidden="true"
        className="size-3.5 animate-spin motion-reduce:animate-none"
      />
      {t("loading")}
    </div>
  );
}

interface InvitationsBodyProps {
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly isSuccess: boolean;
  readonly invitationList: readonly PendingInvitation[];
  readonly onRetry: () => void;
  readonly onEmptied: () => void;
}

function InvitationsBody({
  isPending,
  isError,
  isSuccess,
  invitationList,
  onRetry,
  onEmptied,
}: InvitationsBodyProps) {
  const t = useTranslations("members.invitations");
  return (
    <>
      {isPending && <InvitationsLoading />}
      {isError && <InvitationsLoadError onRetry={onRetry} />}
      {isSuccess && invitationList.length === 0 && (
        <p role="status" className="text-xs text-subtle">
          {t("empty")}
        </p>
      )}
      {invitationList.length > 0 && (
        <ul className="flex max-h-80 flex-col overflow-y-auto">
          {invitationList.map((invitation) => (
            <InvitationRow
              key={invitation._id}
              invitation={invitation}
              onEmptied={onEmptied}
            />
          ))}
        </ul>
      )}
    </>
  );
}

export function InvitationsDialog({
  open,
  onOpenChange,
}: InvitationsDialogProps) {
  const t = useTranslations("members.invitations");
  const invitations = usePendingInvitations();

  const invitationList: readonly PendingInvitation[] = invitations.data ?? [];

  const handleEmptied = () => onOpenChange(false);
  const handleRetry = () => invitations.refetch();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-4 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <InvitationsBody
          isPending={invitations.isPending}
          isError={invitations.isError}
          isSuccess={invitations.isSuccess}
          invitationList={invitationList}
          onRetry={handleRetry}
          onEmptied={handleEmptied}
        />
      </DialogContent>
    </Dialog>
  );
}
