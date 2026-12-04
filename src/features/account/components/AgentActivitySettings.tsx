import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AGENT_AUDIT_RETENTION_DAYS,
  type AgentActivityEntry,
} from "@/domain/agent-audit";
import { useAgentActivity } from "@/features/account/hooks/useAgentActivity";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { useTranslations } from "next-intl";
import { useState } from "react";

const CARD_CLASS = "max-w-lg gap-4 border-edge bg-bg/50 p-4 shadow-none";
const SKELETON_ROWS = ["first", "second", "third"] as const;

function ActivitySkeleton() {
  const t = useTranslations("settings.activity");
  return (
    <div role="status" className="flex flex-col">
      <span className="sr-only">{t("loading")}</span>
      {SKELETON_ROWS.map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="flex flex-col gap-1.5 border-b border-edge py-3 last:border-b-0"
        >
          <span className="h-4 w-40 animate-pulse rounded bg-field motion-reduce:animate-none" />
          <span className="h-3 w-56 animate-pulse rounded bg-field motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}

function entryScope(entry: AgentActivityEntry): string | null {
  const names = [entry.organizationName, entry.projectName].filter(
    (name) => name !== null,
  );
  return names.length === 0 ? null : names.join(" / ");
}

function useEntryText(entry: AgentActivityEntry, now: Date) {
  const t = useTranslations("settings.activity");
  const { formatPastDate } = usePastDateFormat();
  const when = formatPastDate(entry.createdAt, now);
  const outcome =
    entry.outcome === "error" && entry.errorCode !== null
      ? t("failedWith", { code: entry.errorCode })
      : t(`outcome.${entry.outcome}`);
  const meta = [t(`access.${entry.access}`), entryScope(entry), when.label]
    .filter((part) => part !== null)
    .join(" · ");
  return { outcome, meta, whenTitle: when.title };
}

function ActivityRow({
  entry,
  now,
}: {
  readonly entry: AgentActivityEntry;
  readonly now: Date;
}) {
  const text = useEntryText(entry, now);
  const outcomeClass =
    entry.outcome === "error" ? "text-destructive" : "text-subtle";
  return (
    <li className="flex items-start justify-between gap-3 border-b border-edge py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-xs font-medium" title={entry.tool}>
          {entry.toolTitle}
        </span>
        <span
          className="truncate text-2xs text-subtle tabular-nums"
          title={text.whenTitle}
        >
          {text.meta}
        </span>
      </div>
      <span className={`shrink-0 text-2xs ${outcomeClass}`}>
        {text.outcome}
      </span>
    </li>
  );
}

function ActivityHeader() {
  const t = useTranslations("settings.activity");
  return (
    <div className="flex flex-col gap-1 pr-8">
      <h2 className="text-sm font-semibold">{t("title")}</h2>
      <p className="text-xs text-subtle">{t("description")}</p>
    </div>
  );
}

function ActivityError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("settings.activity");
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

function ActivityList({
  entries,
  now,
}: {
  readonly entries: readonly AgentActivityEntry[];
  readonly now: Date;
}) {
  const t = useTranslations("settings.activity");
  if (entries.length === 0) {
    return (
      <p role="status" className="text-xs text-subtle">
        {t("empty")}
      </p>
    );
  }
  return (
    <ul className="flex flex-col">
      {entries.map((entry) => (
        <ActivityRow key={entry.id} entry={entry} now={now} />
      ))}
    </ul>
  );
}

function ActivityBody({ now }: { readonly now: Date }) {
  const t = useTranslations("settings.activity");
  const activity = useAgentActivity();
  const entries = activity.data?.pages.flatMap((page) => page.entries) ?? [];
  if (activity.isPending) return <ActivitySkeleton />;
  if (activity.isError) {
    return <ActivityError onRetry={() => void activity.refetch()} />;
  }
  return (
    <>
      <ActivityList entries={entries} now={now} />
      {activity.hasNextPage && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start text-xs"
          disabled={activity.isFetchingNextPage}
          onClick={() => void activity.fetchNextPage()}
        >
          {activity.isFetchingNextPage ? t("loadingMore") : t("loadMore")}
        </Button>
      )}
    </>
  );
}

export function AgentActivitySettings() {
  const t = useTranslations("settings.activity");
  const [now] = useState(() => new Date());
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <ActivityHeader />
      <Card className={CARD_CLASS}>
        <p className="text-xs font-medium">{t("recent")}</p>
        <ActivityBody now={now} />
        <p className="text-2xs text-faint">
          {t("retention", { days: AGENT_AUDIT_RETENTION_DAYS })}
        </p>
      </Card>
    </div>
  );
}
