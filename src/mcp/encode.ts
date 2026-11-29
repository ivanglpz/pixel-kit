import { encode } from "@toon-format/toon";

export function toToon(value: Record<string, unknown>): string {
  return encode(value);
}
