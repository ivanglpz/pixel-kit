import { describe, expect, it, vi } from "vitest";
import { EmbedFetchError } from "@/editor/services/embed";
import { failedState, shouldRetry } from "./useEmbedPage";

describe("shouldRetry", () => {
  it("does not retry an expired or invalid link", () => {
    expect(shouldRetry(0, new EmbedFetchError("expired", "x"))).toBe(false);
    expect(shouldRetry(0, new EmbedFetchError("invalid", "x"))).toBe(false);
  });

  it("retries other failures up to the limit", () => {
    expect(shouldRetry(0, new EmbedFetchError("failed", "x"))).toBe(true);
    expect(shouldRetry(1, new Error("network"))).toBe(true);
    expect(shouldRetry(2, new Error("network"))).toBe(false);
  });
});

describe("failedState", () => {
  it("shows expired and invalid links without a retry", () => {
    const retry = vi.fn();

    expect(failedState(new EmbedFetchError("expired", "x"), retry)).toEqual({
      kind: "expired",
    });
    expect(failedState(new EmbedFetchError("invalid", "x"), retry)).toEqual({
      kind: "invalid",
    });
  });

  it("offers a retry for any other error", () => {
    const retry = vi.fn();
    const state = failedState(new Error("network"), retry);

    expect(state).toEqual({ kind: "error", retry });
  });
});
