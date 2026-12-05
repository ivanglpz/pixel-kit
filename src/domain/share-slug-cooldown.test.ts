import { describe, expect, it } from "vitest";
import {
  checkSlugCooldown,
  nextSlugChangeAllowedAt,
} from "./share-slug-cooldown";

const CHANGED_AT = new Date("2026-12-01T00:00:00.000Z");

describe("nextSlugChangeAllowedAt", () => {
  it("allows the first three changes with no wait", () => {
    expect(nextSlugChangeAllowedAt(0, null)).toBeNull();
    expect(nextSlugChangeAllowedAt(1, CHANGED_AT)).toBeNull();
    expect(nextSlugChangeAllowedAt(2, CHANGED_AT)).toBeNull();
  });

  it.each([
    [3, "2026-12-11T00:00:00.000Z"],
    [4, "2026-12-16T00:00:00.000Z"],
    [5, "2026-12-31T00:00:00.000Z"],
    [9, "2026-12-31T00:00:00.000Z"],
  ])("waits the next step after %s changes", (count, expected) => {
    expect(nextSlugChangeAllowedAt(count, CHANGED_AT)?.toISOString()).toBe(
      expected,
    );
  });
});

describe("checkSlugCooldown", () => {
  it("blocks until the date and allows from it", () => {
    const wait = checkSlugCooldown(
      new Date("2026-12-05T00:00:00.000Z"),
      3,
      CHANGED_AT,
    );
    expect(wait.kind).toBe("wait");
    expect(
      checkSlugCooldown(new Date("2026-12-11T00:00:00.000Z"), 3, CHANGED_AT),
    ).toEqual({ kind: "allowed" });
  });
});
