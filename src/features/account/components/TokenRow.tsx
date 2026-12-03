import { Button } from "@/components/ui/button";
import type { AccessTokenSummary } from "@/domain/access-tokens";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { useTranslations } from "next-intl";

interface TokenRowProps {
  readonly token: AccessTokenSummary;
  readonly now: Date;
  readonly onRevoke: (token: AccessTokenSummary) => void;
}

function useTokenMeta(token: AccessTokenSummary, now: Date) {
  const t = useTranslations("settings.tokens");
  const { formatPastDate } = usePastDateFormat();

  const created = formatPastDate(token.createdAt, now);
  const lastUsed =
    token.lastUsedAt === null ? null : formatPastDate(token.lastUsedAt, now);
  const createdText = t("created", { when: created.label });
  const usageText =
    lastUsed === null
      ? t("neverUsed")
      : t("lastUsed", { when: lastUsed.label });
  const createdTitle = t("created", { when: created.title });
  const metaTitle =
    lastUsed === null
      ? createdTitle
      : `${createdTitle} · ${t("lastUsed", { when: lastUsed.title })}`;

  return {
    meta: `${token.prefix} · ${createdText} · ${usageText}`,
    metaTitle,
  };
}

export function TokenRow({ token, now, onRevoke }: TokenRowProps) {
  const t = useTranslations("settings.tokens");
  const { meta, metaTitle } = useTokenMeta(token, now);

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
        {t("revoke")}
      </Button>
    </li>
  );
}
