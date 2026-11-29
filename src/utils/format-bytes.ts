const BYTES_PER_UNIT = 1024;

const LARGE_UNITS = ["MB", "GB", "TB"] as const;

function formatDecimal(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < BYTES_PER_UNIT) return `${Math.round(bytes)} B`;
  const kilobytes = bytes / BYTES_PER_UNIT;
  if (Math.round(kilobytes) < BYTES_PER_UNIT) {
    return `${Math.round(kilobytes)} KB`;
  }
  const exponent = Math.min(
    Math.max(1, Math.floor(Math.log(kilobytes) / Math.log(BYTES_PER_UNIT))),
    LARGE_UNITS.length,
  );
  const value = kilobytes / BYTES_PER_UNIT ** exponent;
  return `${formatDecimal(value)} ${LARGE_UNITS[exponent - 1]}`;
}
