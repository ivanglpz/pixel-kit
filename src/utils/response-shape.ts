export type Fields = Readonly<Record<string, unknown>>;

export function shapeError(what: string): Error {
  return new Error(`The ${what} response has an unexpected shape`);
}

export function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function asFields(value: unknown, what: string): Fields {
  if (!isFields(value)) throw shapeError(what);
  return { ...value };
}

export function asString(value: unknown, what: string): string {
  if (typeof value !== "string") throw shapeError(what);
  return value;
}

export function asNullableString(value: unknown, what: string): string | null {
  return value === null ? null : asString(value, what);
}

export function asNumber(value: unknown, what: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw shapeError(what);
  }
  return value;
}

export function asList(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) throw shapeError(what);
  return value;
}
