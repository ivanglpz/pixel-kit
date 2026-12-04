import { describe, expect, it } from "vitest";
import { pageToShow } from "./useSetProjectCover";

describe("pageToShow", () => {
  it("shows the page chosen as the cover", () => {
    expect(pageToShow({ _id: "project-1", coverPageId: "page-2" })).toBe(
      "page-2",
    );
  });

  it("stays where it is when the cover is automatic", () => {
    expect(pageToShow({ _id: "project-1", coverPageId: null })).toBeNull();
  });
});
