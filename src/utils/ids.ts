const ENTITY_ID_PATTERN = /^[0-9a-f]{24}$/i;
const TIMESTAMP_HEX_LENGTH = 8;
const RANDOM_BYTE_COUNT = 8;
const MILLISECONDS_PER_SECOND = 1000;

export function isEntityId(value: unknown): value is string {
  return typeof value === "string" && ENTITY_ID_PATTERN.test(value);
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

export function newEntityId(): string {
  const seconds = Math.floor(Date.now() / MILLISECONDS_PER_SECOND);
  const timestamp = seconds.toString(16).padStart(TIMESTAMP_HEX_LENGTH, "0");
  const random = globalThis.crypto.getRandomValues(
    new Uint8Array(RANDOM_BYTE_COUNT),
  );
  return `${timestamp}${toHex(random)}`;
}
