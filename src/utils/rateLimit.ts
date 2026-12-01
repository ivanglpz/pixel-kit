export const RATE_LIMIT_WINDOW_MS = 60 * 1000;
export const RATE_LIMIT_PER_WINDOW = 120;
export const DEFAULT_CALL_COST = 1;
export const SCREENSHOT_CALL_COST = 5;
export const IMAGE_UPLOAD_CALL_COST = 5;

export interface RateLimitWindow {
  readonly startedAt: number;
  readonly count: number;
}

export interface RateLimitPolicy {
  readonly limit: number;
  readonly windowMs: number;
}

export type RequestCost =
  | { readonly kind: "ok"; readonly cost: number }
  | { readonly kind: "too-expensive"; readonly cost: number };

export type RateLimitDecision =
  | { readonly kind: "allowed"; readonly window: RateLimitWindow }
  | { readonly kind: "limited"; readonly retryAfterSeconds: number };

export const MCP_RATE_LIMIT: RateLimitPolicy = {
  limit: RATE_LIMIT_PER_WINDOW,
  windowMs: RATE_LIMIT_WINDOW_MS,
};

function isExpired(
  window: RateLimitWindow,
  now: number,
  policy: RateLimitPolicy,
): boolean {
  return now >= window.startedAt + policy.windowMs;
}

export function decideRateLimit(
  window: RateLimitWindow,
  now: number,
  cost: number,
  policy: RateLimitPolicy,
): RateLimitDecision {
  const current = isExpired(window, now, policy)
    ? { startedAt: now, count: 0 }
    : window;
  if (current.count + cost > policy.limit) {
    return {
      kind: "limited",
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((current.startedAt + policy.windowMs - now) / 1000),
      ),
    };
  }
  return {
    kind: "allowed",
    window: { startedAt: current.startedAt, count: current.count + cost },
  };
}

export interface RateLimitCharge {
  readonly expiredUntil: number;
  readonly maxCountBeforeCharge: number;
}

export function resolveRateLimitCharge(
  now: number,
  cost: number,
  policy: RateLimitPolicy,
): RateLimitCharge {
  return {
    expiredUntil: now - policy.windowMs,
    maxCountBeforeCharge: policy.limit - cost,
  };
}
