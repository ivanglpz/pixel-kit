import { encode } from "@toon-format/toon";

export function toToon(value: Readonly<Record<string, unknown>>): string {
  return encode(value);
}
