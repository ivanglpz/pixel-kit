import { describe, expect, it } from "vitest";
import {
  PROJECT_PROMPT_MAX_LENGTH,
  isProjectPromptRejected,
  isProjectPromptTooLong,
  readProjectPrompt,
  readProjectPromptPatch,
} from "./project-prompt";

describe("project prompt", () => {
  it("trims text and treats anything else as empty", () => {
    expect(readProjectPrompt("  a landing page  ")).toBe("a landing page");
    expect(readProjectPrompt(42)).toBe("");
    expect(readProjectPrompt(null)).toBe("");
  });

  it("flags prompts over the limit", () => {
    expect(isProjectPromptTooLong("a".repeat(PROJECT_PROMPT_MAX_LENGTH))).toBe(
      false,
    );
    expect(
      isProjectPromptTooLong("a".repeat(PROJECT_PROMPT_MAX_LENGTH + 1)),
    ).toBe(true);
  });

  it("keeps the prompt when the body omits it or sends one over the limit", () => {
    expect(readProjectPromptPatch({})).toBeNull();
    expect(
      readProjectPromptPatch({
        prompt: "a".repeat(PROJECT_PROMPT_MAX_LENGTH + 1),
      }),
    ).toBeNull();
  });

  it("rejects a body whose prompt is over the limit", () => {
    expect(isProjectPromptRejected({})).toBe(false);
    expect(isProjectPromptRejected({ prompt: "ok" })).toBe(false);
    expect(
      isProjectPromptRejected({
        prompt: "a".repeat(PROJECT_PROMPT_MAX_LENGTH + 1),
      }),
    ).toBe(true);
  });

  it("clears the prompt with an empty string and sets it with text", () => {
    expect(readProjectPromptPatch({ prompt: "" })).toBe("");
    expect(readProjectPromptPatch({ prompt: " hi " })).toBe("hi");
  });
});
