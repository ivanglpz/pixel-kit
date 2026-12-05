import { IconButton } from "@/components/ui/icon-button";
import { InvitationsDialog, usePendingInvitations } from "@/features/members";
import { Inbox } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

export function InvitationsInbox() {
  const t = useTranslations("dashboard.invitationsInbox");
  const invitations = usePendingInvitations();

  const [isOpen, setIsOpen] = useState(false);

  const count = invitations.data === undefined ? 0 : invitations.data.length;

  const handleOpen = () => setIsOpen(true);

  return (
    <>
      <div className="relative">
        <IconButton
          aria-label={t("label", { count })}
          tooltipSide="bottom"
          onClick={handleOpen}
        >
          <Inbox aria-hidden="true" />
        </IconButton>
        {count > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-1 min-w-4 rounded-full bg-brand px-1 text-center text-2xs leading-4 text-on-brand"
          >
            {count}
          </span>
        )}
      </div>
      <InvitationsDialog open={isOpen} onOpenChange={setIsOpen} />
    </>
  );
}
