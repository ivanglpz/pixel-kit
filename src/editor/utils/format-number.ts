export const DEFAULT_PRECISION = 1;

interface ParsedTerm {
  readonly value: number;
  readonly rest: readonly string[];
}

export function roundTo(value: number, precision: number): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor + 0;
}

export function formatNumber(value: number, precision: number): string {
  return String(roundTo(value, precision));
}

export function clampNumber(
  value: number,
  min: number | null,
  max: number | null,
): number {
  const lowerBounded = min === null ? value : Math.max(value, min);
  return max === null ? lowerBounded : Math.min(lowerBounded, max);
}

function parseFactor(tokens: readonly string[]): ParsedTerm | null {
  const [head, ...rest] = tokens;
  if (head === undefined) return null;
  if (head === "-" || head === "+") {
    const operand = parseFactor(rest);
    if (operand === null) return null;
    return {
      value: head === "-" ? -operand.value : operand.value,
      rest: operand.rest,
    };
  }
  const value = Number(head);
  return Number.isFinite(value) ? { value, rest } : null;
}

function continueProduct(accumulated: ParsedTerm): ParsedTerm | null {
  const [operator, ...afterOperator] = accumulated.rest;
  if (operator !== "*" && operator !== "/") return accumulated;
  const next = parseFactor(afterOperator);
  if (next === null) return null;
  const value =
    operator === "*"
      ? accumulated.value * next.value
      : accumulated.value / next.value;
  return continueProduct({ value, rest: next.rest });
}

function continueSum(accumulated: ParsedTerm): ParsedTerm | null {
  const [operator, ...afterOperator] = accumulated.rest;
  if (operator !== "+" && operator !== "-") return accumulated;
  const first = parseFactor(afterOperator);
  const next = first === null ? null : continueProduct(first);
  if (next === null) return null;
  const value =
    operator === "+"
      ? accumulated.value + next.value
      : accumulated.value - next.value;
  return continueSum({ value, rest: next.rest });
}

export function parseNumberInput(text: string): number | null {
  const compact = text.replace(/\s+/g, "").replace(/,/g, ".");
  if (compact === "") return null;
  const tokens = compact.match(/\d+\.?\d*|\.\d+|[+\-*/]|./g) ?? [];
  if (tokens.join("") !== compact) return null;
  const first = parseFactor(tokens);
  const product = first === null ? null : continueProduct(first);
  const result = product === null ? null : continueSum(product);
  if (result === null || result.rest.length > 0) return null;
  return Number.isFinite(result.value) ? result.value : null;
}
