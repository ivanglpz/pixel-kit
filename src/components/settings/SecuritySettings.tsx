import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useUser } from "@/hooks/useUser";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { useState } from "react";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { useTranslations } from "next-intl";

export function SecuritySettings() {
  const t = useTranslations("settings.security");
  const user = useUser();
  const { formatPastDate } = usePastDateFormat();

  const [isChanging, setIsChanging] = useState(false);
  const [now] = useState(() => new Date());

  const passwordUpdatedAt = user.data?.passwordUpdatedAt ?? null;
  const hasPassword = user.data?.hasPassword ?? null;
  const lastChanged =
    passwordUpdatedAt === null ? null : formatPastDate(passwordUpdatedAt, now);

  const handleStartChange = () => setIsChanging(true);
  const handleEndChange = () => setIsChanging(false);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">{t("title")}</h2>
        <p className="text-xs text-subtle">{t("description")}</p>
      </div>
      <Card className="max-w-lg gap-4 border-edge bg-bg/50 p-4 shadow-none">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs font-medium">{t("password")}</p>
            {hasPassword === false && (
              <p className="text-2xs text-subtle">{t("noPassword")}</p>
            )}
            {hasPassword === true && lastChanged !== null && (
              <p
                title={lastChanged.title}
                className="truncate text-2xs text-subtle"
              >
                {t("lastChanged", { when: lastChanged.label })}
              </p>
            )}
          </div>
          {!isChanging && hasPassword !== null && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={handleStartChange}
            >
              {hasPassword ? t("changePassword") : t("setPassword")}
            </Button>
          )}
        </div>
        {isChanging && (
          <>
            <Separator />
            <ChangePasswordForm
              requiresCurrentPassword={hasPassword !== false}
              onDone={handleEndChange}
            />
          </>
        )}
      </Card>
    </div>
  );
}
