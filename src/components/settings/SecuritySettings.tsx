import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useUser } from "@/hooks/useUser";
import { formatPastDate } from "@/utils/edited";
import { useState } from "react";
import { ChangePasswordForm } from "./ChangePasswordForm";

export function SecuritySettings() {
  const user = useUser();

  const [isChanging, setIsChanging] = useState(false);
  const [now] = useState(() => new Date());

  const passwordUpdatedAt = user.data?.passwordUpdatedAt ?? null;
  const lastChanged =
    passwordUpdatedAt === null ? null : formatPastDate(passwordUpdatedAt, now);

  const handleStartChange = () => setIsChanging(true);
  const handleEndChange = () => setIsChanging(false);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">Security</h2>
        <p className="text-xs text-subtle">Keep your account protected.</p>
      </div>
      <Card className="max-w-lg gap-4 border-edge bg-bg/50 p-4 shadow-none">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs font-medium">Password</p>
            {lastChanged !== null && (
              <p
                title={lastChanged.title}
                className="truncate text-2xs text-subtle"
              >
                Last changed {lastChanged.label}
              </p>
            )}
          </div>
          {!isChanging && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={handleStartChange}
            >
              Change password
            </Button>
          )}
        </div>
        {isChanging && (
          <>
            <Separator />
            <ChangePasswordForm onDone={handleEndChange} />
          </>
        )}
      </Card>
    </div>
  );
}
