const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const HEXTET_PATTERN = /^[0-9a-f]{1,4}$/;
const IPV6_HEXTETS = 8;
const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal"];
const TRAILING_DOTS = /\.+$/;

interface Ipv4Range {
  readonly base: readonly [number, number, number, number];
  readonly prefix: number;
}

const BLOCKED_IPV4_RANGES: readonly Ipv4Range[] = [
  { base: [0, 0, 0, 0], prefix: 8 },
  { base: [10, 0, 0, 0], prefix: 8 },
  { base: [100, 64, 0, 0], prefix: 10 },
  { base: [127, 0, 0, 0], prefix: 8 },
  { base: [169, 254, 0, 0], prefix: 16 },
  { base: [172, 16, 0, 0], prefix: 12 },
  { base: [192, 0, 0, 0], prefix: 24 },
  { base: [192, 0, 2, 0], prefix: 24 },
  { base: [192, 168, 0, 0], prefix: 16 },
  { base: [198, 18, 0, 0], prefix: 15 },
  { base: [198, 51, 100, 0], prefix: 24 },
  { base: [203, 0, 113, 0], prefix: 24 },
  { base: [224, 0, 0, 0], prefix: 3 },
];

function parseIpv4(address: string): readonly number[] | null {
  const match = IPV4_PATTERN.exec(address);
  if (match === null) return null;
  const octets = match.slice(1).map(Number);
  return octets.every((octet) => octet <= 255) ? octets : null;
}

function ipv4ToNumber(octets: readonly number[]): number {
  return octets.reduce((value, octet) => value * 256 + octet, 0);
}

function isInIpv4Range(value: number, range: Ipv4Range): boolean {
  const size = 2 ** (32 - range.prefix);
  const start = ipv4ToNumber(range.base);
  return value >= start && value < start + size;
}

function isBlockedIpv4(octets: readonly number[]): boolean {
  const value = ipv4ToNumber(octets);
  return BLOCKED_IPV4_RANGES.some((range) => isInIpv4Range(value, range));
}

function embeddedIpv4Hextets(address: string): readonly string[] | null {
  const lastColon = address.lastIndexOf(":");
  const tail = address.slice(lastColon + 1);
  if (!tail.includes(".")) return [];
  const octets = parseIpv4(tail);
  if (octets === null) return null;
  const [a, b, c, d] = octets;
  if (
    a === undefined ||
    b === undefined ||
    c === undefined ||
    d === undefined
  ) {
    return null;
  }
  return [(a * 256 + b).toString(16), (c * 256 + d).toString(16)];
}

function parseHextets(part: string): readonly string[] | null {
  if (part === "") return [];
  const hextets = part.split(":");
  return hextets.every((hextet) => HEXTET_PATTERN.test(hextet))
    ? hextets
    : null;
}

function parseIpv6(address: string): readonly number[] | null {
  const lower = address.toLowerCase();
  const embedded = embeddedIpv4Hextets(lower);
  if (embedded === null) return null;
  const withoutIpv4 =
    embedded.length === 0
      ? lower
      : `${lower.slice(0, lower.lastIndexOf(":") + 1)}${embedded.join(":")}`;
  const halves = withoutIpv4.split("::");
  if (halves.length > 2) return null;
  const [headText, tailText] = halves;
  if (headText === undefined) return null;
  const head = parseHextets(headText);
  const tail = tailText === undefined ? [] : parseHextets(tailText);
  if (head === null || tail === null) return null;
  const missing = IPV6_HEXTETS - head.length - tail.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  return [...head, ...Array.from({ length: missing }, () => "0"), ...tail].map(
    (hextet) => Number.parseInt(hextet, 16),
  );
}

function ipv4FromHextets(high: number, low: number): readonly number[] {
  return [high >> 8, high & 0xff, low >> 8, low & 0xff];
}

function isZero(values: readonly number[]): boolean {
  return values.every((value) => value === 0);
}

type Hextets = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

function asHextets(values: readonly number[]): Hextets | null {
  const [first, second, third, fourth, fifth, sixth, seventh, eighth] = values;
  if (
    first === undefined ||
    second === undefined ||
    third === undefined ||
    fourth === undefined ||
    fifth === undefined ||
    sixth === undefined ||
    seventh === undefined ||
    eighth === undefined
  ) {
    return null;
  }
  return [first, second, third, fourth, fifth, sixth, seventh, eighth];
}

const RESERVED_IPV6_RANGES: readonly ((hextets: Hextets) => boolean)[] = [
  (hextets) => isZero(hextets.slice(0, 7)),
  ([first]) => (first & 0xfe00) === 0xfc00,
  ([first]) => (first & 0xffc0) === 0xfe80,
  ([first]) => (first & 0xffc0) === 0xfec0,
  ([first]) => (first & 0xff00) === 0xff00,
  ([first, second]) => first === 0x2001 && second === 0x0db8,
  ([first, second]) => first === 0x2001 && second === 0x0000,
  (hextets) =>
    isZero(hextets.slice(0, 4)) && hextets[4] === 0xffff && hextets[5] === 0,
];

function embeddedIpv4Address(hextets: Hextets): readonly number[] | null {
  const [first, second, third, , , sixth, seventh, eighth] = hextets;
  const isMapped = isZero(hextets.slice(0, 5)) && sixth === 0xffff;
  const isCompatible = isZero(hextets.slice(0, 6));
  const isNat64 = first === 0x64 && second === 0xff9b;
  if (isMapped || isCompatible || isNat64) {
    return ipv4FromHextets(seventh, eighth);
  }
  if (first === 0x2002) return ipv4FromHextets(second, third);
  return null;
}

function isBlockedIpv6(values: readonly number[]): boolean {
  const hextets = asHextets(values);
  if (hextets === null) return true;
  if (RESERVED_IPV6_RANGES.some((isReserved) => isReserved(hextets))) {
    return true;
  }
  const embedded = embeddedIpv4Address(hextets);
  return embedded !== null && isBlockedIpv4(embedded);
}

export function isPublicAddress(address: string): boolean {
  const ipv4 = parseIpv4(address);
  if (ipv4 !== null) return !isBlockedIpv4(ipv4);
  const ipv6 = parseIpv6(address.replace(/^\[|\]$/g, ""));
  if (ipv6 !== null) return !isBlockedIpv6(ipv6);
  return false;
}

function isIpLiteral(hostname: string): boolean {
  return hostname.startsWith("[") || parseIpv4(hostname) !== null;
}

function isBlockedHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    BLOCKED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  );
}

export function parseRemoteImageUrl(src: string): URL | null {
  if (!URL.canParse(src)) return null;
  const url = new URL(src);
  if (url.protocol !== "https:") return null;
  if (url.username !== "" || url.password !== "" || url.port !== "") {
    return null;
  }
  const hostname = url.hostname.toLowerCase().replace(TRAILING_DOTS, "");
  if (hostname === "" || isBlockedHostname(hostname)) return null;
  if (isIpLiteral(hostname) && !isPublicAddress(hostname)) return null;
  return url;
}
