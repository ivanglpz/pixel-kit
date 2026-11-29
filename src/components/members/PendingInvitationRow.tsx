import { Button } from "@/components/ui/button";
import { useCancelInvitation } from "@/hooks/useMemberMutations";
import type { OrganizationInvitation } from "@/utils/invitations";
import { describeInvitationExpiry } from "@/utils/members";
import { ROLE_LABELS } from "@/utils/organizationPermissions";
import { Loader2, Mail } from "lucide-react";
import { MEMBER_ROW_CLASS } from "./MemberRow";

interface PendingInvitationRowProps {
  readonly organizationId: string;
  readonly invitation: OrganizationInvitation;
  readonly canCancel: boolean;
  readonly now: Date;
}

export function PendingInvitationRow({
  organizationId,
  invitation,
  canCancel,
  now,
}: PendingInvitationRowProps) {
  const cancelInvitation = useCancelInvitation(organizationId);

  const meta = `Invited by ${invitation.invitedByName} · ${describeInvitationExpiry(invitation.expiresAt, now)}`;

  const handleCancel = () => cancelInvitation.mutate(invitation._id);

  return (
    <li className={MEMBER_ROW_CLASS}>
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-field"
        >
          <Mail className="size-3.5 text-subtle" />
        </span>
        <div className="flex min-w-0 flex-col">
          <span
            className="truncate text-xs font-medium"
            title={invitation.email}
          >
            {invitation.email}
          </span>
          <span className="truncate text-2xs text-subtle md:hidden">
            {meta}
          </span>
        </div>
      </div>
      <span
        className="hidden truncate text-2xs text-subtle md:block"
        title={meta}
      >
        {meta}
      </span>
      <div className="flex items-center justify-end gap-1">
        <span className="text-xs text-subtle">
          {ROLE_LABELS[invitation.role]}
        </span>
        {canCancel && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            disabled={cancelInvitation.isPending}
            onClick={handleCancel}
          >
            {cancelInvitation.isPending && (
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {cancelInvitation.isPending ? "Cancelling..." : "Cancel invite"}
          </Button>
        )}
      </div>
    </li>
  );
}
