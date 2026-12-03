const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function expandHex(digits: string): string {
  if (digits.length !== 3) return digits;
  return digits
    .split("")
    .map((digit) => digit + digit)
    .join("");
}

export function withAlpha(color: string, alpha: number): string {
  const match = HEX_COLOR.exec(color.trim());
  const hex = match === null ? undefined : match[1];
  if (hex === undefined) return color;
  const digits = expandHex(hex);
  const red = parseInt(digits.slice(0, 2), 16);
  const green = parseInt(digits.slice(2, 4), 16);
  const blue = parseInt(digits.slice(4, 6), 16);
  const own = digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1;
  const resolved = Math.min(Math.max(alpha, 0), 1) * own;
  return `rgba(${red}, ${green}, ${blue}, ${resolved})`;
}
