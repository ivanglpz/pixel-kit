import { Button } from "@/components/ui/button";
import { useCancelInvitation } from "@/features/members/hooks/useMemberMutations";
import type { OrganizationInvitation } from "@/domain/invitations";
import { invitationDaysLeft } from "@/domain/members";
import { Loader2, Mail } from "lucide-react";
import { MEMBER_ROW_CLASS } from "./MemberRow";
import { useTranslations } from "next-intl";

interface PendingInvitationRowProps {
  readonly organizationId: string;
  readonly invitation: OrganizationInvitation;
  readonly canCancel: boolean;
  readonly now: Date;
}

interface InvitationIdentityProps {
  readonly email: string;
  readonly meta: string;
}

function InvitationIdentity({ email, meta }: InvitationIdentityProps) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-field"
      >
        <Mail className="size-3.5 text-subtle" />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-xs font-medium" title={email}>
          {email}
        </span>
        <span className="truncate text-2xs text-subtle md:hidden">{meta}</span>
      </div>
    </div>
  );
}

interface CancelInvitationButtonProps {
  readonly isPending: boolean;
  readonly onCancel: () => void;
}

function CancelInvitationButton({
  isPending,
  onCancel,
}: CancelInvitationButtonProps) {
  const t = useTranslations("members.pending");
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="text-xs"
      disabled={isPending}
      onClick={onCancel}
    >
      {isPending && (
        <Loader2
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      )}
      {isPending ? t("cancelling") : t("cancel")}
    </Button>
  );
}

export function PendingInvitationRow({
  organizationId,
  invitation,
  canCancel,
  now,
}: PendingInvitationRowProps) {
  const t = useTranslations("members.pending");
  const tRoles = useTranslations("members.roles");
  const cancelInvitation = useCancelInvitation(organizationId);

  const daysLeft = invitationDaysLeft(invitation.expiresAt, now);
  const expiry =
    daysLeft === null ? t("expired") : t("expiresIn", { count: daysLeft });
  const meta = t("meta", { name: invitation.invitedByName, expiry });

  const handleCancel = () => cancelInvitation.mutate(invitation._id);

  return (
    <li className={MEMBER_ROW_CLASS}>
      <InvitationIdentity email={invitation.email} meta={meta} />
      <span
        className="hidden truncate text-2xs text-subtle md:block"
        title={meta}
      >
        {meta}
      </span>
      <div className="flex items-center justify-end gap-1">
        <span className="text-xs text-subtle">{tRoles(invitation.role)}</span>
        {canCancel && (
          <CancelInvitationButton
            isPending={cancelInvitation.isPending}
            onCancel={handleCancel}
          />
        )}
      </div>
    </li>
  );
}
