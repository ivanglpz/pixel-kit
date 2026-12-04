import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ConnectionSummary } from "@/domain/mcp-oauth";
import { useConnections } from "@/features/account/hooks/useConnections";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ConnectionRow } from "./ConnectionRow";
import { RevokeConnectionDialog } from "./RevokeConnectionDialog";

const CARD_CLASS = "max-w-lg gap-4 border-edge bg-bg/50 p-4 shadow-none";

function ConnectionsSkeleton() {
  const t = useTranslations("settings.mcpConnections");
  return (
    <div role="status" className="flex flex-col gap-1.5 py-3">
      <span className="sr-only">{t("loading")}</span>
      <span
        aria-hidden="true"
        className="h-4 w-40 animate-pulse rounded bg-field motion-reduce:animate-none"
      />
      <span
        aria-hidden="true"
        className="h-3 w-56 animate-pulse rounded bg-field motion-reduce:animate-none"
      />
    </div>
  );
}

function ConnectionsError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("settings.mcpConnections");
  return (
    <div className="flex flex-col items-start gap-2">
      <Alert variant="destructive" className="py-2 text-xs">
        {t("loadError")}
      </Alert>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs"
        onClick={onRetry}
      >
        {t("tryAgain")}
      </Button>
    </div>
  );
}

export function ConnectionsCard() {
  const t = useTranslations("settings.mcpConnections");
  const connections = useConnections();
  const [revoking, setRevoking] = useState<ConnectionSummary | null>(null);
  const [now] = useState(() => new Date());

  const items: readonly ConnectionSummary[] = connections.data ?? [];

  const handleRetry = () => void connections.refetch();
  const handleClose = () => setRevoking(null);

  return (
    <Card className={CARD_CLASS}>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium">{t("title")}</p>
        <p className="text-xs text-subtle">{t("description")}</p>
      </div>
      {connections.isPending && <ConnectionsSkeleton />}
      {connections.isError && <ConnectionsError onRetry={handleRetry} />}
      {connections.isSuccess && items.length === 0 && (
        <p role="status" className="text-xs text-subtle">
          {t("empty")}
        </p>
      )}
      {items.length > 0 && (
        <ul className="flex flex-col">
          {items.map((connection) => (
            <ConnectionRow
              key={connection.id}
              connection={connection}
              now={now}
              onRevoke={setRevoking}
            />
          ))}
        </ul>
      )}
      <RevokeConnectionDialog connection={revoking} onClose={handleClose} />
    </Card>
  );
}
