import { describe, expect, it } from "vitest";
import {
  decideRateLimit,
  resolveRateLimitCharge,
  type RateLimitPolicy,
} from "@/utils/rateLimit";

const POLICY: RateLimitPolicy = { limit: 3, windowMs: 60_000 };
const STARTED_AT = 1_000_000;

describe("decideRateLimit", () => {
  it("allows a call inside the window and under the limit", () => {
    const decision = decideRateLimit(
      { startedAt: STARTED_AT, count: 1 },
      STARTED_AT + 10_000,
      1,
      POLICY,
    );

    expect(decision).toEqual({
      kind: "allowed",
      window: { startedAt: STARTED_AT, count: 2 },
    });
  });

  it("limits a call once the limit is reached and says how long to wait", () => {
    const decision = decideRateLimit(
      { startedAt: STARTED_AT, count: 3 },
      STARTED_AT + 15_000,
      1,
      POLICY,
    );

    expect(decision).toEqual({ kind: "limited", retryAfterSeconds: 45 });
  });

  it("restarts an expired window", () => {
    const now = STARTED_AT + 60_000;

    const decision = decideRateLimit(
      { startedAt: STARTED_AT, count: 3 },
      now,
      1,
      POLICY,
    );

    expect(decision).toEqual({
      kind: "allowed",
      window: { startedAt: now, count: 1 },
    });
  });
});

describe("resolveRateLimitCharge", () => {
  it("marks a window as expired from the same instant decideRateLimit restarts it", () => {
    const now = STARTED_AT + 60_000;

    const charge = resolveRateLimitCharge(now, 1, POLICY);

    expect(charge.expiredUntil).toBe(STARTED_AT);
    expect(
      decideRateLimit(
        { startedAt: charge.expiredUntil, count: 3 },
        now,
        1,
        POLICY,
      ),
    ).toEqual({ kind: "allowed", window: { startedAt: now, count: 1 } });
  });

  it("only charges a live window while the count leaves room for the cost", () => {
    const now = STARTED_AT + 10_000;

    const charge = resolveRateLimitCharge(now, 1, POLICY);

    expect(charge.maxCountBeforeCharge).toBe(2);
    expect(
      decideRateLimit(
        { startedAt: STARTED_AT, count: charge.maxCountBeforeCharge },
        now,
        1,
        POLICY,
      ).kind,
    ).toBe("allowed");
    expect(
      decideRateLimit(
        { startedAt: STARTED_AT, count: charge.maxCountBeforeCharge + 1 },
        now,
        1,
        POLICY,
      ).kind,
    ).toBe("limited");
  });
});
