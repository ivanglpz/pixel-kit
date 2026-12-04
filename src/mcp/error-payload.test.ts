import { describe, expect, it } from "vitest";
import {
  AGENT_ERROR_CODES,
  errorText,
  INTERNAL_ERROR_MESSAGE,
  isAgentErrorCode,
  toErrorPayload,
} from "./error-payload";

describe("toErrorPayload", () => {
  it("marks conflicts, rate limits and internal errors as retryable", () => {
    const retryable = AGENT_ERROR_CODES.filter(
      (code) => toErrorPayload(code, "x").retryable,
    );

    expect(retryable).toEqual(["conflict", "rate_limited", "internal"]);
  });

  it("keeps the code and the actionable message", () => {
    expect(toErrorPayload("not_found", "call list_projects.")).toEqual({
      code: "not_found",
      message: "call list_projects.",
      retryable: false,
      reference: null,
    });
  });
});

describe("errorText", () => {
  it("reads code first, then what to do", () => {
    const text = errorText(toErrorPayload("forbidden", "ask an owner."));

    expect(text).toBe("forbidden: ask an owner.");
  });

  it("adds the reference of an internal error so support can find it", () => {
    const text = errorText(
      toErrorPayload("internal", INTERNAL_ERROR_MESSAGE, "ab12cd34"),
    );

    expect(text).toBe(
      `internal: ${INTERNAL_ERROR_MESSAGE} Reference: ab12cd34.`,
    );
  });
});

describe("isAgentErrorCode", () => {
  it("accepts known codes and rejects the rest", () => {
    expect(isAgentErrorCode("conflict")).toBe(true);
    expect(isAgentErrorCode("Internal Server Error")).toBe(false);
  });
});
