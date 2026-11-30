import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { buildGuestAuthHref } from "@/utils/organizationRoutes";
import type { GateReason } from "../utils/accountGate";

interface SignupGateDialogProps {
  readonly reason: GateReason | null;
  readonly onClose: () => void;
}

export function SignupGateDialog({ reason, onClose }: SignupGateDialogProps) {
  const t = useTranslations("editor.guest.gate");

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
          <Button variant="outline" size="sm" asChild>
            <Link href={buildGuestAuthHref("login", shownReason)}>
              {t("logIn")}
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link href={buildGuestAuthHref("signup", shownReason)}>
              {t("signUp")}
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
