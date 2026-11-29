import { Button } from "@/components/ui/button";
import type { AccessTokenSummary } from "@/utils/accessTokens";
import { describeTokenUsage } from "@/utils/accessTokens";
import { formatPastDate } from "@/utils/edited";

interface TokenRowProps {
  readonly token: AccessTokenSummary;
  readonly now: Date;
  readonly onRevoke: (token: AccessTokenSummary) => void;
}

export function TokenRow({ token, now, onRevoke }: TokenRowProps) {
  const created = formatPastDate(token.createdAt, now);
  const lastUsed =
    token.lastUsedAt === null ? null : formatPastDate(token.lastUsedAt, now);
  const meta = describeTokenUsage(
    token,
    created.label,
    lastUsed === null ? null : lastUsed.label,
  );
  const metaTitle =
    lastUsed === null
      ? `Created ${created.title}`
      : `Created ${created.title} · Last used ${lastUsed.title}`;

  const handleRevoke = () => onRevoke(token);

  return (
    <li className="flex items-center justify-between gap-3 border-b border-edge py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-xs font-medium" title={token.name}>
          {token.name}
        </span>
        <span
          className="truncate text-2xs text-subtle tabular-nums"
          title={metaTitle}
        >
          {meta}
        </span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="shrink-0 text-xs"
        onClick={handleRevoke}
      >
        Revoke
      </Button>
    </li>
  );
}
