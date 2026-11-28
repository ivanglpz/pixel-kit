function sanitizeValue(input: unknown): unknown {
  if (Array.isArray(input)) {
    return input.map(sanitizeValue);
  }

  if (typeof input === "object" && input !== null) {
    return Object.fromEntries(
      Object.entries(input)
        .filter(([key]) => !key.startsWith("$") && !key.includes("."))
        .map(([key, value]) => [key, sanitizeValue(value)]),
    );
  }

  return input;
}

export function sanitizeInput<T>(input: T): T {
  return sanitizeValue(input) as T;
}
