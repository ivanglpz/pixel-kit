export interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

export interface Hsva {
  readonly h: number;
  readonly s: number;
  readonly v: number;
  readonly a: number;
}

export interface Hsla {
  readonly h: number;
  readonly s: number;
  readonly l: number;
  readonly a: number;
}

const COLOR_PATTERN = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const TRANSPARENT_WORD = "transparent";
const MAX_BYTE = 255;
const FULL_TURN = 360;
const PERCENT = 100;
const SIXTH_TURN = 60;
const HEX_RADIX = 16;
const BYTE_DIGITS = 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function expandDigits(digits: string): string {
  return digits.length <= 4
    ? digits
        .split("")
        .map((digit) => digit + digit)
        .join("")
    : digits;
}

function byteAt(digits: string, index: number): number {
  const start = index * BYTE_DIGITS;
  return parseInt(digits.slice(start, start + BYTE_DIGITS), HEX_RADIX);
}

function toByteHex(channel: number): string {
  return clamp(Math.round(channel), 0, MAX_BYTE)
    .toString(HEX_RADIX)
    .padStart(BYTE_DIGITS, "0");
}

export function normalizeHue(hue: number): number {
  return ((hue % FULL_TURN) + FULL_TURN) % FULL_TURN;
}

export function parseColor(value: string): Rgba | null {
  const text = value.trim().toLowerCase();
  if (text === TRANSPARENT_WORD) return { r: 255, g: 255, b: 255, a: 0 };
  const digits = COLOR_PATTERN.exec(text)?.[1];
  if (digits === undefined) return null;
  const full = expandDigits(digits);
  const alpha = full.length === 8 ? byteAt(full, 3) / MAX_BYTE : 1;
  return {
    r: byteAt(full, 0),
    g: byteAt(full, 1),
    b: byteAt(full, 2),
    a: alpha,
  };
}

export function toHex(color: Rgba): string {
  const alphaByte = Math.round(clamp(color.a, 0, 1) * MAX_BYTE);
  const alpha = alphaByte === MAX_BYTE ? "" : toByteHex(alphaByte);
  return `#${toByteHex(color.r)}${toByteHex(color.g)}${toByteHex(color.b)}${alpha}`;
}

export function rgbaToHsva(color: Rgba, fallbackHue: number): Hsva {
  const red = color.r / MAX_BYTE;
  const green = color.g / MAX_BYTE;
  const blue = color.b / MAX_BYTE;
  const max = Math.max(red, green, blue);
  const delta = max - Math.min(red, green, blue);
  const saturation = max === 0 ? 0 : (delta / max) * PERCENT;
  return {
    h: delta === 0 ? fallbackHue : hueOf(red, green, blue, max, delta),
    s: saturation,
    v: max * PERCENT,
    a: color.a,
  };
}

function hueOf(
  red: number,
  green: number,
  blue: number,
  max: number,
  delta: number,
): number {
  if (max === red) return normalizeHue(((green - blue) / delta) * SIXTH_TURN);
  if (max === green) return ((blue - red) / delta + 2) * SIXTH_TURN;
  return ((red - green) / delta + 4) * SIXTH_TURN;
}

function hsvChannel(hue: number, s: number, v: number, offset: number): number {
  const k = (offset + hue / SIXTH_TURN) % 6;
  return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
}

export function hsvaToRgba(color: Hsva): Rgba {
  const hue = normalizeHue(color.h);
  const s = clamp(color.s, 0, PERCENT) / PERCENT;
  const v = clamp(color.v, 0, PERCENT) / PERCENT;
  return {
    r: Math.round(hsvChannel(hue, s, v, 5) * MAX_BYTE),
    g: Math.round(hsvChannel(hue, s, v, 3) * MAX_BYTE),
    b: Math.round(hsvChannel(hue, s, v, 1) * MAX_BYTE),
    a: color.a,
  };
}

export function hsvaToHsla(color: Hsva): Hsla {
  const s = clamp(color.s, 0, PERCENT) / PERCENT;
  const v = clamp(color.v, 0, PERCENT) / PERCENT;
  const lightness = v * (1 - s / 2);
  const spread = Math.min(lightness, 1 - lightness);
  return {
    h: normalizeHue(color.h),
    s: spread === 0 ? 0 : ((v - lightness) / spread) * PERCENT,
    l: lightness * PERCENT,
    a: color.a,
  };
}

export function hslaToHsva(color: Hsla): Hsva {
  const s = clamp(color.s, 0, PERCENT) / PERCENT;
  const lightness = clamp(color.l, 0, PERCENT) / PERCENT;
  const v = lightness + s * Math.min(lightness, 1 - lightness);
  return {
    h: normalizeHue(color.h),
    s: v === 0 ? 0 : 2 * (1 - lightness / v) * PERCENT,
    v: v * PERCENT,
    a: color.a,
  };
}

export function ensureVisible(color: Hsva): Hsva {
  return color.a === 0 ? { ...color, a: 1 } : color;
}

export function hsvaToHex(color: Hsva): string {
  return toHex(hsvaToRgba(color));
}
