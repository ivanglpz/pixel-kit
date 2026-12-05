import { describe, expect, it } from "vitest";
import { readOrigin } from "./useConnectAi";

describe("readOrigin", () => {
  it("is empty without a window", () => {
    expect(readOrigin()).toBe("");
  });
});
