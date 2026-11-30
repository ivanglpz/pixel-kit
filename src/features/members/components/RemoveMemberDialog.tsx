import { Alert } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useRemoveMember } from "@/features/members/hooks/useMemberMutations";
import type { OrganizationMember } from "@/domain/members";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface RemoveMemberDialogProps {
  readonly organizationId: string;
  readonly organizationName: string;
  readonly member: OrganizationMember | null;
  readonly onClose: () => void;
}

export function RemoveMemberDialog({
  organizationId,
  organizationName,
  member,
  onClose,
}: RemoveMemberDialogProps) {
  const t = useTranslations("members.remove");
  const removeMember = useRemoveMember(organizationId);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || removeMember.isPending) return;
    removeMember.reset();
    onClose();
  };

  const handleRemove = () => {
    if (member === null) return;
    removeMember.mutate(member, {
      onSuccess: () => {
        removeMember.reset();
        onClose();
      },
    });
  };

  return (
    <AlertDialog open={member !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">
            {member !== null && t("title", { name: member.fullName })}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {t("description", { organization: organizationName })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {removeMember.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            {t("error")}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={removeMember.isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={removeMember.isPending}
            onClick={handleRemove}
          >
            {removeMember.isPending && (
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {removeMember.isPending ? t("removing") : t("submit")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
