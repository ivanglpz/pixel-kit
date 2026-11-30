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

function InvitationRow({
  invitation,
  onEmptied,
}: {
  readonly invitation: PendingInvitation;
  readonly onEmptied: () => void;
}) {
  const t = useTranslations("members.invitations");
  const tRoles = useTranslations("members.roles");
  const accept = useAcceptInvitation(onEmptied);
  const decline = useDeclineInvitation(onEmptied);

  const isBusy = accept.isPending || decline.isPending;
  const hasFailed = accept.isError || decline.isError;

  const handleAccept = () => {
    decline.reset();
    accept.mutate(invitation);
  };
  const handleDecline = () => {
    accept.reset();
    decline.mutate(invitation);
  };

  return (
    <li className="flex flex-col gap-1 border-b border-edge py-3 last:border-b-0">
      <div className="flex items-center gap-3">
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
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs"
          disabled={isBusy}
          onClick={handleDecline}
        >
          {decline.isPending && (
            <Loader2
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
          )}
          {decline.isPending ? t("declining") : t("decline")}
        </Button>
        <Button
          type="button"
          size="sm"
          className="bg-brand text-xs text-on-brand hover:bg-brand/90"
          disabled={isBusy}
          onClick={handleAccept}
        >
          {accept.isPending && (
            <Loader2
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
          )}
          {accept.isPending ? t("accepting") : t("accept")}
        </Button>
      </div>
      {hasFailed && (
        <p role="alert" className="text-2xs text-destructive">
          {t("updateError")}
        </p>
      )}
    </li>
  );
}

export function InvitationsDialog({
  open,
  onOpenChange,
}: InvitationsDialogProps) {
  const t = useTranslations("members.invitations");
  const invitations = usePendingInvitations();

  const invitationList = invitations.data ?? [];

  const handleEmptied = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-4 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        {invitations.isPending && (
          <div
            role="status"
            className="flex items-center gap-2 text-xs text-subtle"
          >
            <Loader2
              aria-hidden="true"
              className="size-3.5 animate-spin motion-reduce:animate-none"
            />
            {t("loading")}
          </div>
        )}
        {invitations.isError && (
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
              onClick={() => invitations.refetch()}
            >
              {t("tryAgain")}
            </Button>
          </Alert>
        )}
        {invitations.isSuccess && invitationList.length === 0 && (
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
                onEmptied={handleEmptied}
              />
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
