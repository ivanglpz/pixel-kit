import {
  DEFAULT_CALL_COST,
  SCREENSHOT_CALL_COST,
  type RequestCost,
} from "@/utils/rateLimit";

export const MAX_SCREENSHOT_PAGES = 6;
export const SCREENSHOT_PAGES_CALL_COST =
  SCREENSHOT_CALL_COST * MAX_SCREENSHOT_PAGES;

const TOOL_CALL_METHOD = "tools/call";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function calledToolOf(message: unknown): string | null {
  if (!isRecord(message) || message.method !== TOOL_CALL_METHOD) return null;
  const { params } = message;
  if (!isRecord(params) || typeof params.name !== "string") return null;
  return params.name;
}

function messageCost(
  message: unknown,
  toolCosts: Readonly<Record<string, number>>,
): number {
  const tool = calledToolOf(message);
  if (tool === null || !Object.hasOwn(toolCosts, tool)) {
    return DEFAULT_CALL_COST;
  }
  const cost = toolCosts[tool];
  return cost === undefined ? DEFAULT_CALL_COST : cost;
}

function totalCostOf(
  body: unknown,
  toolCosts: Readonly<Record<string, number>>,
): number {
  if (!Array.isArray(body)) return messageCost(body, toolCosts);
  const total = body.reduce<number>(
    (sum, message) => sum + messageCost(message, toolCosts),
    0,
  );
  return Math.max(DEFAULT_CALL_COST, total);
}

export function callCostOf(
  body: unknown,
  toolCosts: Readonly<Record<string, number>>,
  maxCost: number,
): RequestCost {
  const cost = totalCostOf(body, toolCosts);
  return cost > maxCost
    ? { kind: "too-expensive", cost }
    : { kind: "ok", cost };
}
