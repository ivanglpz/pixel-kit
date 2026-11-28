const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const ABSOLUTE_AFTER_DAYS = 7;

const SHORT_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const FULL_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  dateStyle: "full",
  timeStyle: "short",
});

export interface FormattedDate {
  readonly label: string;
  readonly title: string;
}

function pluralize(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}

function formatRelative(date: Date, elapsedMs: number): string {
  if (elapsedMs < MINUTE_MS) return "just now";
  if (elapsedMs < HOUR_MS)
    return pluralize(Math.floor(elapsedMs / MINUTE_MS), "minute");
  if (elapsedMs < DAY_MS)
    return pluralize(Math.floor(elapsedMs / HOUR_MS), "hour");
  const days = Math.floor(elapsedMs / DAY_MS);
  if (days === 1) return "yesterday";
  if (days < ABSOLUTE_AFTER_DAYS) return pluralize(days, "day");
  return SHORT_DATE_FORMAT.format(date);
}

export function formatPastDate(isoDate: string, now: Date): FormattedDate {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return { label: "recently", title: "" };
  const elapsedMs = Math.max(0, now.getTime() - date.getTime());
  return {
    label: formatRelative(date, elapsedMs),
    title: FULL_DATE_FORMAT.format(date),
  };
}

export function formatEditedAt(updatedAt: string, now: Date): FormattedDate {
  const { label, title } = formatPastDate(updatedAt, now);
  return { label: `Edited ${label}`, title };
}
