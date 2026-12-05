import { describe, expect, it } from "vitest";
import {
  checkShareSlug,
  decideSlugClaim,
  pickFreeSlug,
  suggestShareSlug,
} from "./share-slug";

describe("checkShareSlug", () => {
  it("accepts a normal slug and normalizes case", () => {
    expect(checkShareSlug("project", " Kawai-Coffee ")).toEqual({
      kind: "valid",
      slug: "kawai-coffee",
    });
  });

  it.each([
    ["organization", "ab", "too-short"],
    ["organization", "a".repeat(41), "too-long"],
    ["project", "a".repeat(61), "too-long"],
    ["project", "-bad", "invalid-characters"],
    ["project", "with space", "invalid-characters"],
    ["organization", "api", "reserved"],
    ["organization", "pixel-kit", "reserved"],
    ["project", "settings", "reserved"],
    ["project", "665f1c2b9a1e4b0012345678", "reserved"],
  ] as const)("rejects %s %s as %s", (kind, value, reason) => {
    expect(checkShareSlug(kind, value)).toEqual({ kind: "invalid", reason });
  });

  it("lets a word reserved for organizations be a project slug", () => {
    expect(checkShareSlug("project", "docs")).toEqual({
      kind: "valid",
      slug: "docs",
    });
  });
});

describe("suggestShareSlug", () => {
  it("builds a slug from a name without accents or symbols", () => {
    expect(suggestShareSlug("project", "Café  Kawai!")).toBe("cafe-kawai");
  });

  it("falls back when the name has no usable characters", () => {
    expect(suggestShareSlug("organization", "!!!")).toBe("team");
    expect(suggestShareSlug("project", "")).toBe("design");
  });

  it("never suggests a reserved word", () => {
    expect(suggestShareSlug("organization", "API")).not.toBe("api");
    expect(
      checkShareSlug("organization", suggestShareSlug("organization", "API"))
        .kind,
    ).toBe("valid");
  });
});

describe("pickFreeSlug", () => {
  it("keeps the base when it is free", () => {
    expect(pickFreeSlug("acme", new Set(), 40)).toBe("acme");
  });

  it("numbers the slug from 2 when it is taken", () => {
    expect(pickFreeSlug("acme", new Set(["acme"]), 40)).toBe("acme-2");
    expect(pickFreeSlug("acme", new Set(["acme", "acme-2"]), 40)).toBe(
      "acme-3",
    );
  });

  it("stays inside the maximum length", () => {
    const base = "a".repeat(40);
    expect(pickFreeSlug(base, new Set([base]), 40)).toHaveLength(40);
  });
});

describe("decideSlugClaim", () => {
  it("claims a free slug, reuses the own one and refuses another owner's", () => {
    expect(decideSlugClaim(null, "a")).toEqual({ kind: "claim" });
    expect(decideSlugClaim({ targetId: "a" }, "a")).toEqual({ kind: "reuse" });
    expect(decideSlugClaim({ targetId: "b" }, "a")).toEqual({ kind: "taken" });
  });
});
