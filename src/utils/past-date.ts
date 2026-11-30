const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const ABSOLUTE_AFTER_DAYS = 7;

export interface FormattedDate {
  readonly label: string;
  readonly title: string;
}

export type PastDate =
  | { readonly kind: "invalid" }
  | { readonly kind: "justNow"; readonly title: string }
  | {
      readonly kind: "relative";
      readonly label: string;
      readonly title: string;
    };

function formatRelative(date: Date, elapsedMs: number, locale: string): string {
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (elapsedMs < HOUR_MS)
    return relative.format(-Math.floor(elapsedMs / MINUTE_MS), "minute");
  if (elapsedMs < DAY_MS)
    return relative.format(-Math.floor(elapsedMs / HOUR_MS), "hour");
  const days = Math.floor(elapsedMs / DAY_MS);
  if (days < ABSOLUTE_AFTER_DAYS) return relative.format(-days, "day");
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function describePastDate(
  isoDate: string,
  now: Date,
  locale: string,
): PastDate {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return { kind: "invalid" };
  const elapsedMs = Math.max(0, now.getTime() - date.getTime());
  const title = new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
  if (elapsedMs < MINUTE_MS) return { kind: "justNow", title };
  return {
    kind: "relative",
    label: formatRelative(date, elapsedMs, locale),
    title,
  };
}
