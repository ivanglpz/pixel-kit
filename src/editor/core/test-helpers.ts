export function expectDefined<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`expected ${label} to be defined`);
  return value;
}

export function expectPresent<T>(value: T | null, label: string): T {
  if (value === null) throw new Error(`expected ${label} to be present`);
  return value;
}
