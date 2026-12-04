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
import type { ConnectionSummary } from "@/domain/mcp-oauth";
import { useRevokeConnection } from "@/features/account/hooks/useConnectionMutations";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface RevokeConnectionDialogProps {
  readonly connection: ConnectionSummary | null;
  readonly onClose: () => void;
}

interface ConfirmRevokeButtonProps {
  readonly isPending: boolean;
  readonly onConfirm: () => void;
}

function ConfirmRevokeButton({
  isPending,
  onConfirm,
}: ConfirmRevokeButtonProps) {
  const t = useTranslations("settings.mcpConnections.revokeDialog");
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
      {isPending ? t("revoking") : t("confirm")}
    </Button>
  );
}

function useRevokeFlow(
  connection: ConnectionSummary | null,
  onClose: () => void,
) {
  const revokeConnection = useRevokeConnection();

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || revokeConnection.isPending) return;
    revokeConnection.reset();
    onClose();
  };

  const handleRevoke = () => {
    if (connection === null) return;
    revokeConnection.mutate(connection.id, {
      onSuccess: () => {
        revokeConnection.reset();
        onClose();
      },
    });
  };

  return { revokeConnection, handleOpenChange, handleRevoke };
}

export function RevokeConnectionDialog({
  connection,
  onClose,
}: RevokeConnectionDialogProps) {
  const t = useTranslations("settings.mcpConnections.revokeDialog");
  const { revokeConnection, handleOpenChange, handleRevoke } = useRevokeFlow(
    connection,
    onClose,
  );

  return (
    <AlertDialog open={connection !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">
            {connection !== null && t("title", { name: connection.clientName })}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {t("description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {revokeConnection.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            {t("error")}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={revokeConnection.isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <ConfirmRevokeButton
            isPending={revokeConnection.isPending}
            onConfirm={handleRevoke}
          />
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
