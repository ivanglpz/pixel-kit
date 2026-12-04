import { encode } from "@toon-format/toon";
import { sanitizeDeep } from "./untrusted";

export function toToon(value: Readonly<Record<string, unknown>>): string {
  return encode(sanitizeDeep(value));
}
