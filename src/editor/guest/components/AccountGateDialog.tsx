import { useTranslations } from "next-intl";
import { OAuthProviderButton, usePressedProvider } from "@/features/account";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OAuthProvider } from "@/domain/oauth";
import { buildGuestImportHref } from "@/config/routes";
import type { GateReason } from "@/editor/utils/accountGate";
import { markPendingLogin } from "@/editor/guest/hooks/useAbandonedLogin";

interface AccountGateDialogProps {
  readonly reason: GateReason | null;
  readonly providers: readonly OAuthProvider[];
  readonly isLoginUnfinished: boolean;
  readonly onClose: () => void;
}

interface GateActionsProps {
  readonly providers: readonly OAuthProvider[];
  readonly onClose: () => void;
}

function GateActions({ providers, onClose }: GateActionsProps) {
  const t = useTranslations("editor.guest.gate");
  const [pressed, setPressed] = usePressedProvider();

  const handlePress = (provider: OAuthProvider) => {
    markPendingLogin(provider);
    setPressed(provider);
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {providers.map((provider) => (
        <OAuthProviderButton
          key={provider}
          provider={provider}
          next={buildGuestImportHref()}
          source="guest_gate"
          pressed={pressed}
          onPress={handlePress}
        />
      ))}
      <p className="text-center text-xs text-subtle">{t("meta")}</p>
      <div role="separator" className="my-1 h-px bg-edge" />
      <Button variant="ghost" className="w-full min-w-0" onClick={onClose}>
        <span className="min-w-0 truncate">{t("keepGoing")}</span>
      </Button>
    </div>
  );
}

export function AccountGateDialog({
  reason,
  providers,
  isLoginUnfinished,
  onClose,
}: AccountGateDialogProps) {
  const t = useTranslations("editor.guest.gate");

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
        {isLoginUnfinished && (
          <p
            role="status"
            className="rounded-md bg-muted px-3 py-2 text-xs text-text"
          >
            {t("unfinished")}
          </p>
        )}
        <GateActions providers={providers} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}
