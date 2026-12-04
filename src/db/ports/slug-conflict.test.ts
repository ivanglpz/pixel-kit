import { describe, expect, it } from "vitest";
import { isSlugConflict, SlugConflictError } from "./slug-conflict";

describe("isSlugConflict", () => {
  it("recognizes only the slug conflict error", () => {
    expect(isSlugConflict(new SlugConflictError())).toBe(true);
    expect(isSlugConflict(new Error("other"))).toBe(false);
    expect(isSlugConflict(null)).toBe(false);
  });
});
