import { InvitationsDialog } from "@/components/members/InvitationsDialog";
import { Button } from "@/components/ui/button";
import { usePendingInvitations } from "@/hooks/usePendingInvitations";
import { Mail } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";

export function InvitationsBanner() {
  const t = useTranslations("dashboard.invitationsBanner");
  const invitations = usePendingInvitations();

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const count = invitations.data === undefined ? 0 : invitations.data.length;

  const handleReview = () => setIsDialogOpen(true);

  return (
    <>
      {count > 0 && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg bg-brand-soft px-3 py-2 text-xs"
        >
          <Mail aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1">{t("pending", { count })}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={handleReview}
          >
            {t("review")}
          </Button>
        </div>
      )}
      <InvitationsDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
