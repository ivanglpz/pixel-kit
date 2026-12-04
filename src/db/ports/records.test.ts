import { describe, expect, it } from "vitest";
import { NO_DETAILS_PATCH } from "./records";

describe("NO_DETAILS_PATCH", () => {
  it("changes nothing, cover page included", () => {
    expect(NO_DETAILS_PATCH).toEqual({
      name: null,
      previewUrl: null,
      coverPage: { kind: "keep" },
      isPublic: null,
    });
  });
});
