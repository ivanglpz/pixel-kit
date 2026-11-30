import { useTranslations } from "next-intl";
import { usePressedProvider } from "@/hooks/usePressedProvider";
import { OAuthProviderButton } from "@/components/auth/OAuthProviderButton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OAuthProvider } from "@/utils/oauth";
import { buildGuestImportHref } from "@/utils/organizationRoutes";
import type { GateReason } from "@/editor/utils/accountGate";

interface AccountGateDialogProps {
  readonly reason: GateReason | null;
  readonly providers: readonly OAuthProvider[];
  readonly onClose: () => void;
}

export function AccountGateDialog({
  reason,
  providers,
  onClose,
}: AccountGateDialogProps) {
  const t = useTranslations("editor.guest.gate");

  const [pressed, setPressed] = usePressedProvider();

  const shownReason = reason ?? "save";

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  return (
    <Dialog open={reason !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t(`reasons.${shownReason}`)}</DialogDescription>
        </DialogHeader>
        <div className="flex min-w-0 flex-col gap-2">
          {providers.map((provider) => (
            <OAuthProviderButton
              key={provider}
              provider={provider}
              next={buildGuestImportHref()}
              pressed={pressed}
              onPress={setPressed}
            />
          ))}
          <p className="text-center text-xs text-subtle">{t("meta")}</p>
          <div role="separator" className="my-1 h-px bg-edge" />
          <Button variant="ghost" className="w-full min-w-0" onClick={onClose}>
            <span className="min-w-0 truncate">{t("keepGoing")}</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
