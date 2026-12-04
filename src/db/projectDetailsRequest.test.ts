import { describe, expect, it } from "vitest";
import { NO_DETAILS_PATCH } from "./ports/records";
import { readDetailsPatch } from "./projectDetailsRequest";

describe("readDetailsPatch cover page", () => {
  it("keeps the cover when the body does not mention it", () => {
    expect(readDetailsPatch({ name: "A" })).toEqual({
      ...NO_DETAILS_PATCH,
      name: "A",
    });
  });

  it("sets a page as the cover", () => {
    expect(readDetailsPatch({ coverPageId: "page-2" }).coverPage).toEqual({
      kind: "set",
      pageId: "page-2",
    });
  });

  it("clears the cover with null", () => {
    expect(readDetailsPatch({ coverPageId: null }).coverPage).toEqual({
      kind: "set",
      pageId: null,
    });
  });

  it("ignores empty or non-text covers", () => {
    expect(readDetailsPatch({ coverPageId: "" }).coverPage).toEqual({
      kind: "keep",
    });
    expect(readDetailsPatch({ coverPageId: 7 }).coverPage).toEqual({
      kind: "keep",
    });
  });
});
