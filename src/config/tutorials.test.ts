import { describe, expect, it } from "vitest";
import {
  ARTICLE_TUTORIAL_SLUGS,
  isArticleTutorialSlug,
  tutorialPath,
  tutorialPosition,
} from "./tutorials";

describe("tutorials", () => {
  it("builds every tutorial path under /tutorials", () => {
    expect(tutorialPath("getting-started")).toBe("/tutorials/getting-started");
    expect(tutorialPath("mcp")).toBe("/tutorials/mcp");
  });

  it("leaves the MCP guide out of the article tutorials", () => {
    expect(ARTICLE_TUTORIAL_SLUGS).not.toContain("mcp");
    expect(isArticleTutorialSlug("mcp")).toBe(false);
    expect(isArticleTutorialSlug("sharing")).toBe(true);
    expect(isArticleTutorialSlug("unknown")).toBe(false);
  });

  it("points each tutorial to the next one and the last to none", () => {
    expect(tutorialPosition("getting-started")).toEqual({
      index: 1,
      total: 6,
      next: "organizations",
    });
    expect(tutorialPosition("sharing").next).toBe("mcp");
    expect(tutorialPosition("self-hosting").next).toBeNull();
  });
});
