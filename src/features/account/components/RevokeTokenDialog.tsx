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
import { useRevokeAccessToken } from "@/features/account/hooks/useAccessTokenMutations";
import type { AccessTokenSummary } from "@/domain/access-tokens";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface RevokeTokenDialogProps {
  readonly token: AccessTokenSummary | null;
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
  const t = useTranslations("settings.tokens.revokeDialog");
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

function useRevokeFlow(token: AccessTokenSummary | null, onClose: () => void) {
  const revokeToken = useRevokeAccessToken();

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || revokeToken.isPending) return;
    revokeToken.reset();
    onClose();
  };

  const handleRevoke = () => {
    if (token === null) return;
    revokeToken.mutate(token.id, {
      onSuccess: () => {
        revokeToken.reset();
        onClose();
      },
    });
  };

  return { revokeToken, handleOpenChange, handleRevoke };
}

export function RevokeTokenDialog({ token, onClose }: RevokeTokenDialogProps) {
  const t = useTranslations("settings.tokens.revokeDialog");
  const { revokeToken, handleOpenChange, handleRevoke } = useRevokeFlow(
    token,
    onClose,
  );

  return (
    <AlertDialog open={token !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">
            {token !== null && t("title", { name: token.name })}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {t("description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {revokeToken.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            {t("error")}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={revokeToken.isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <ConfirmRevokeButton
            isPending={revokeToken.isPending}
            onConfirm={handleRevoke}
          />
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
