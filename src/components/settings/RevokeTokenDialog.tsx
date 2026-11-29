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
import { useRevokeAccessToken } from "@/hooks/useAccessTokenMutations";
import type { AccessTokenSummary } from "@/utils/accessTokens";
import { Loader2 } from "lucide-react";

interface RevokeTokenDialogProps {
  readonly token: AccessTokenSummary | null;
  readonly onClose: () => void;
}

export function RevokeTokenDialog({ token, onClose }: RevokeTokenDialogProps) {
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

  return (
    <AlertDialog open={token !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="border-edge bg-panel text-text">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">
            Revoke &quot;{token?.name}&quot;?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            Any tool using this token will lose access to your projects right
            away. This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {revokeToken.isError && (
          <Alert variant="destructive" className="py-2 text-xs">
            We couldn&apos;t revoke this token. Try again.
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={revokeToken.isPending}>
            Cancel
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={revokeToken.isPending}
            onClick={handleRevoke}
          >
            {revokeToken.isPending && (
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {revokeToken.isPending ? "Revoking..." : "Revoke"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
