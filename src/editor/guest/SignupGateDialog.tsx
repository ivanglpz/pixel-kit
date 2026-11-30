import { useTranslations } from "next-intl";
import { usePressedProvider } from "@/hooks/usePressedProvider";
import { OAuthProviderButton } from "@/components/auth/OAuthProviderButton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OAuthProvider } from "@/utils/oauth";
import { buildGuestImportHref } from "@/utils/organizationRoutes";
import type { GateReason } from "../utils/accountGate";

interface SignupGateDialogProps {
  readonly reason: GateReason | null;
  readonly providers: readonly OAuthProvider[];
  readonly onClose: () => void;
}

export function SignupGateDialog({
  reason,
  providers,
  onClose,
}: SignupGateDialogProps) {
  const t = useTranslations("editor.guest.gate");

  const [pressed, setPressed] = usePressedProvider();

  const shownReason = reason ?? "save";

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  return (
    <Dialog open={reason !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t(`reasons.${shownReason}`)}</DialogDescription>
        </DialogHeader>
        <p className="text-xs text-subtle">{t("meta")}</p>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t("keepGoing")}
          </Button>
          {providers.map((provider) => (
            <OAuthProviderButton
              key={provider}
              provider={provider}
              next={buildGuestImportHref()}
              size="sm"
              pressed={pressed}
              onPress={setPressed}
            />
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
