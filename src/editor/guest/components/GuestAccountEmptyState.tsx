import { Button } from "@/components/ui/button";
import { UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAccountGate } from "@/editor/hooks/useAccountGate";

export function GuestAccountEmptyState() {
  const t = useTranslations("editor.guest.empty");
  const { requestAccount } = useAccountGate();

  return (
    <div
      role="status"
      className="flex flex-col items-center gap-1 px-4 py-8 text-center"
    >
      <UserPlus aria-hidden="true" size={20} className="text-faint" />
      <p className="text-xs font-medium text-text">{t("title")}</p>
      <p className="text-2xs text-subtle">{t("description")}</p>
      <Button
        type="button"
        size="sm"
        className="mt-2 bg-brand text-xs text-on-brand hover:bg-brand/90"
        onClick={() => requestAccount("save")}
      >
        {t("signUp")}
      </Button>
    </div>
  );
}
