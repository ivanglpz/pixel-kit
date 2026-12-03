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
import { useDisconnectOAuthAccount } from "@/features/account/hooks/useAccount";
import { OAUTH_PROVIDER_LABELS, type OAuthProvider } from "@/domain/oauth";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface DisconnectAccountDialogProps {
  readonly provider: OAuthProvider | null;
  readonly onClose: () => void;
}

interface ConfirmDisconnectButtonProps {
  readonly isPending: boolean;
  readonly onConfirm: () => void;
}

function ConfirmDisconnectButton({
  isPending,
  onConfirm,
}: ConfirmDisconnectButtonProps) {
  const t = useTranslations("settings.connections");
  return (
    <Button
      type="button"
      disabled={isPending}
      onClick={onConfirm}
      className="bg-destructive text-white hover:bg-destructive/90"
    >
      {isPending && (
        <Loader2
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      )}
      {isPending ? t("disconnecting") : t("dialog.confirm")}
    </Button>
  );
}

function useDisconnectFlow(
  provider: OAuthProvider | null,
  onClose: () => void,
) {
  const disconnect = useDisconnectOAuthAccount();

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || disconnect.isPending) return;
    disconnect.reset();
    onClose();
  };

  const handleDisconnect = () => {
    if (provider === null) return;
    disconnect.mutate(provider, {
      onSuccess: () => {
        disconnect.reset();
        onClose();
      },
    });
  };

  return { disconnect, handleOpenChange, handleDisconnect };
}

export function DisconnectAccountDialog({
  provider,
  onClose,
}: DisconnectAccountDialogProps) {
  const t = useTranslations("settings.connections");
  const { disconnect, handleOpenChange, handleDisconnect } = useDisconnectFlow(
    provider,
    onClose,
  );

  const label = provider === null ? "" : OAUTH_PROVIDER_LABELS[provider];

  return (
    <AlertDialog open={provider !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">
            {t("dialog.title", { provider: label })}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {t("dialog.description", { provider: label })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {disconnect.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            {t("toast.disconnectFailed")}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={disconnect.isPending}>
            {t("dialog.cancel")}
          </AlertDialogCancel>
          <ConfirmDisconnectButton
            isPending={disconnect.isPending}
            onConfirm={handleDisconnect}
          />
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
