import { describe, expect, it } from "vitest";
import {
  ARTICLE_TUTORIAL_SLUGS,
  isArticleTutorialSlug,
  toVideoEmbedUrl,
  tutorialPath,
  tutorialPosition,
} from "./docs";

describe("toVideoEmbedUrl", () => {
  it.each([
    [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    ],
    [
      "https://youtu.be/dQw4w9WgXcQ?t=10",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    ],
    [
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    ],
    [
      "https://youtube.com/shorts/dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    ],
    ["https://vimeo.com/123456789", "https://player.vimeo.com/video/123456789"],
    [
      "https://player.vimeo.com/video/123456789",
      "https://player.vimeo.com/video/123456789",
    ],
    [
      "https://www.loom.com/share/0281766fa2d04bb788eaf19e65135184",
      "https://www.loom.com/embed/0281766fa2d04bb788eaf19e65135184",
    ],
  ])("turns %s into an embed URL", (raw, embed) => {
    expect(toVideoEmbedUrl(raw)).toBe(embed);
  });

  it.each([
    undefined,
    "",
    "   ",
    "not a url",
    "javascript:alert(1)",
    "https://example.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com/watch",
    "https://www.youtube.com/watch?v=bad<id>",
    "https://vimeo.com/channels/staff",
    "https://www.loom.com/looms/abc",
  ])("hides the video for %s", (raw) => {
    expect(toVideoEmbedUrl(raw)).toBeNull();
  });
});

describe("tutorials", () => {
  it("builds every tutorial path under /docs", () => {
    expect(tutorialPath("getting-started")).toBe("/docs/getting-started");
    expect(tutorialPath("mcp")).toBe("/docs/mcp");
  });

  it("leaves the MCP guide out of the article tutorials", () => {
    expect(ARTICLE_TUTORIAL_SLUGS).not.toContain("mcp");
    expect(isArticleTutorialSlug("mcp")).toBe(false);
    expect(isArticleTutorialSlug("editor")).toBe(true);
    expect(isArticleTutorialSlug("unknown")).toBe(false);
  });

  it("points each tutorial to the next one and the last to none", () => {
    expect(tutorialPosition("getting-started")).toEqual({
      index: 1,
      total: 7,
      next: "organizations",
    });
    expect(tutorialPosition("sharing").next).toBe("mcp");
    expect(tutorialPosition("self-hosting").next).toBeNull();
  });
});
