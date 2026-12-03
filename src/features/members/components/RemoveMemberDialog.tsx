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

interface ConfirmRemoveButtonProps {
  readonly isPending: boolean;
  readonly onConfirm: () => void;
}

function ConfirmRemoveButton({
  isPending,
  onConfirm,
}: ConfirmRemoveButtonProps) {
  const t = useTranslations("members.remove");
  return (
    <Button
      type="button"
      variant="destructive"
      disabled={isPending}
      onClick={onConfirm}
    >
      {isPending && (
        <Loader2
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      )}
      {isPending ? t("removing") : t("submit")}
    </Button>
  );
}

interface RemoveMemberHeaderProps {
  readonly memberName: string | null;
  readonly organizationName: string;
}

function RemoveMemberHeader({
  memberName,
  organizationName,
}: RemoveMemberHeaderProps) {
  const t = useTranslations("members.remove");
  return (
    <AlertDialogHeader>
      <AlertDialogTitle className="text-base">
        {memberName !== null && t("title", { name: memberName })}
      </AlertDialogTitle>
      <AlertDialogDescription className="text-xs">
        {t("description", { organization: organizationName })}
      </AlertDialogDescription>
    </AlertDialogHeader>
  );
}

function useRemoveFlow(
  organizationId: string,
  member: RemoveMemberDialogProps["member"],
  onClose: () => void,
) {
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

  return { removeMember, handleOpenChange, handleRemove };
}

export function RemoveMemberDialog({
  organizationId,
  organizationName,
  member,
  onClose,
}: RemoveMemberDialogProps) {
  const t = useTranslations("members.remove");
  const { removeMember, handleOpenChange, handleRemove } = useRemoveFlow(
    organizationId,
    member,
    onClose,
  );

  return (
    <AlertDialog open={member !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <RemoveMemberHeader
          memberName={member?.fullName ?? null}
          organizationName={organizationName}
        />
        {removeMember.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            {t("error")}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={removeMember.isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <ConfirmRemoveButton
            isPending={removeMember.isPending}
            onConfirm={handleRemove}
          />
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
