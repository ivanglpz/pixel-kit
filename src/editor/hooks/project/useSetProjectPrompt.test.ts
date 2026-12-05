import { describe, expect, it } from "vitest";
import { promptSavedProperties } from "./useSetProjectPrompt";

describe("promptSavedProperties", () => {
  it("reports a saved prompt", () => {
    expect(promptSavedProperties({ _id: "p1", prompt: "A landing" })).toEqual({
      has_prompt: true,
    });
  });

  it("reports a cleared prompt", () => {
    expect(promptSavedProperties({ _id: "p1", prompt: "" })).toEqual({
      has_prompt: false,
    });
  });
});
