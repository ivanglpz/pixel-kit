import { Button } from "@/components/ui/button";
import type { ConnectionSummary, McpScope } from "@/domain/mcp-oauth";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { useTranslations } from "next-intl";

interface ConnectionRowProps {
  readonly connection: ConnectionSummary;
  readonly now: Date;
  readonly onRevoke: (connection: ConnectionSummary) => void;
}

const SCOPE_KEY = {
  "mcp:read": "scopeRead",
  "mcp:edit": "scopeEdit",
  "mcp:delete": "scopeDelete",
} as const satisfies Record<McpScope, string>;

function useConnectionMeta(connection: ConnectionSummary, now: Date) {
  const t = useTranslations("settings.mcpConnections");
  const { formatPastDate } = usePastDateFormat();

  const created = formatPastDate(connection.createdAt, now);
  const lastUsed =
    connection.lastUsedAt === null
      ? null
      : formatPastDate(connection.lastUsedAt, now);
  const organization = connection.organizationName ?? t("unknownOrganization");
  const scopes = connection.scopes
    .map((scope) => t(SCOPE_KEY[scope]))
    .join(", ");
  const usageText =
    lastUsed === null
      ? t("neverUsed")
      : t("lastUsed", { when: lastUsed.label });

  return {
    access: `${t("connectedTo", { organization })} · ${t("scopesLabel", { scopes })}`,
    usage: `${t("created", { when: created.label })} · ${usageText}`,
  };
}

export function ConnectionRow({
  connection,
  now,
  onRevoke,
}: ConnectionRowProps) {
  const t = useTranslations("settings.mcpConnections");
  const { access, usage } = useConnectionMeta(connection, now);

  const handleRevoke = () => onRevoke(connection);

  return (
    <li className="flex items-center justify-between gap-3 border-b border-edge py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span
          className="truncate text-xs font-medium"
          title={connection.clientName}
        >
          {connection.clientName}
        </span>
        <span className="truncate text-2xs text-subtle" title={access}>
          {access}
        </span>
        <span className="truncate text-2xs text-subtle tabular-nums">
          {usage}
        </span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="shrink-0 text-xs"
        onClick={handleRevoke}
      >
        {t("revoke")}
      </Button>
    </li>
  );
}
