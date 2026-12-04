import { describe, expect, it } from "vitest";
import { thumbnailMarkFor } from "./useThumbnailSync";

const PAGES = [{ id: "page-1" }, { id: "page-2" }];

describe("thumbnailMarkFor", () => {
  it("remembers the saved version and the cover page", () => {
    expect(thumbnailMarkFor({ version: 4, pages: PAGES }, "page-2")).toEqual({
      version: 4,
      coverKey: "page-2",
    });
  });

  it("forgets a cover page that no longer exists", () => {
    expect(thumbnailMarkFor({ version: 4, pages: PAGES }, "gone")).toEqual({
      version: 4,
      coverKey: null,
    });
  });
});
