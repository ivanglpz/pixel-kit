import { describe, expect, it } from "vitest";
import { ProjectSlugRejectedError } from "@/editor/services/project-document";
import { readRejection } from "./useSetProjectSlug";

describe("readRejection", () => {
  it("returns the reason of a rejected address", () => {
    expect(readRejection(new ProjectSlugRejectedError("slug-taken"))).toBe(
      "slug-taken",
    );
  });

  it("returns null for a rejection without reason and for other errors", () => {
    expect(readRejection(new ProjectSlugRejectedError(null))).toBeNull();
    expect(readRejection(new Error("network"))).toBeNull();
    expect(readRejection(null)).toBeNull();
  });
});
