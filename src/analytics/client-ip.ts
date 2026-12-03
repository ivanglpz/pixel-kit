import type { IncomingHttpHeaders } from "node:http";

function firstHeaderValue(
  value: string | readonly string[] | undefined,
): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === undefined) return null;
  const first = raw.split(",")[0]?.trim();
  return first === undefined || first === "" ? null : first;
}

export function readClientIp(headers: IncomingHttpHeaders): string | null {
  return (
    firstHeaderValue(headers["x-forwarded-for"]) ??
    firstHeaderValue(headers["x-real-ip"])
  );
}
