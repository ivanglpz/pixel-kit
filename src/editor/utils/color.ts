export const TRANSPARENT = "transparent";

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const FALLBACK_HEX = "#ffffff";
const NONE_WORDS: readonly string[] = ["none", TRANSPARENT];

function expandHexDigits(digits: string): string {
  return digits.length === 3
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
