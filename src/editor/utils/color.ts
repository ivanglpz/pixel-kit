export const TRANSPARENT = "transparent";

export const TRANSPARENT_SWATCH =
  "bg-[repeating-conic-gradient(var(--color-gray-300)_0%_25%,transparent_0%_50%)] bg-[length:8px_8px]";

const HEX_PATTERN = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FALLBACK_HEX = "#ffffff";
const NONE_WORDS: readonly string[] = ["none", TRANSPARENT];

function expandHexDigits(digits: string): string {
  return digits.length <= 4
    ? digits
        .split("")
        .map((digit) => digit + digit)
        .join("")
    : digits;
}

export function parseHexColor(text: string): string | null {
  const digits = HEX_PATTERN.exec(text.trim())?.[1] ?? null;
  return digits === null ? null : `#${expandHexDigits(digits.toLowerCase())}`;
}

export function parseColorInput(text: string): string | null {
  if (NONE_WORDS.includes(text.trim().toLowerCase())) return TRANSPARENT;
  return parseHexColor(text);
}

export function toPickerColor(value: string): string {
  return parseHexColor(value) ?? FALLBACK_HEX;
}

export function formatColorLabel(value: string): string {
  if (value === TRANSPARENT) return "None";
  return (parseHexColor(value) ?? value).replace("#", "").toUpperCase();
}
