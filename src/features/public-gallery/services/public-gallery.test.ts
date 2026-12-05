import { describe, expect, it } from "vitest";
import { toPublicGalleryPage } from "./public-gallery";

const PROJECT = {
  id: "p1",
  path: "/o/acme/project/landing",
  name: "Landing",
  previewUrl: "https://cdn.example/p1.png",
  prompt: "A landing page for a tea shop",
  updatedAt: null,
};

describe("toPublicGalleryPage", () => {
  it("keeps the canonical path of every design", () => {
    const page = toPublicGalleryPage({
      data: { projects: [PROJECT], nextCursor: null },
    });
    expect(page.projects).toEqual([PROJECT]);
  });

  it("reads a missing prompt as empty", () => {
    const withoutPrompt = { ...PROJECT, prompt: undefined };
    const page = toPublicGalleryPage({
      data: { projects: [withoutPrompt], nextCursor: null },
    });
    expect(page.projects).toEqual([{ ...PROJECT, prompt: "" }]);
  });

  it("drops designs that arrive without a path", () => {
    const withoutPath = { ...PROJECT, path: null };
    const page = toPublicGalleryPage({
      data: { projects: [withoutPath, PROJECT], nextCursor: "c1" },
    });
    expect(page.projects).toEqual([PROJECT]);
    expect(page.nextCursor).toBe("c1");
  });

  it("rejects a response without projects", () => {
    expect(() => toPublicGalleryPage({ data: {} })).toThrow("unexpected shape");
  });
});
