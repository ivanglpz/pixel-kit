import { describe, expect, it } from "vitest";
import { decideSettingsSave, type GalleryDraft } from "./organization-settings";

const saved: GalleryDraft = {
  isPublic: false,
  slug: "acme",
  description: "",
  websiteUrl: "",
};

const base = {
  name: "Acme",
  savedName: "Acme",
  gallery: saved,
  savedGallery: saved,
  currentSlug: "acme",
};

describe("decideSettingsSave single changes", () => {
  it("has nothing to save when no field changed", () => {
    expect(decideSettingsSave(base)).toEqual({ kind: "nothing" });
  });

  it("sends only the name when only the name changed", () => {
    expect(decideSettingsSave({ ...base, name: "  Acme Inc  " })).toEqual({
      kind: "ready",
      name: "Acme Inc",
      gallery: null,
    });
  });

  it("sends only the gallery when only the gallery changed", () => {
    const decision = decideSettingsSave({
      ...base,
      gallery: { ...saved, description: " Hello ", websiteUrl: "acme.studio" },
    });
    expect(decision).toEqual({
      kind: "ready",
      name: null,
      gallery: {
        isPublic: false,
        slug: "acme",
        description: "Hello",
        websiteUrl: "https://acme.studio/",
      },
    });
  });
});

describe("decideSettingsSave combined and invalid input", () => {
  it("sends both when both changed", () => {
    const decision = decideSettingsSave({
      ...base,
      name: "Acme Inc",
      gallery: { ...saved, isPublic: true },
    });
    expect(decision.kind === "ready" && decision.name).toBe("Acme Inc");
    expect(decision.kind === "ready" && decision.gallery?.isPublic).toBe(true);
  });

  it("blocks the whole save when the name is empty", () => {
    const decision = decideSettingsSave({
      ...base,
      name: "   ",
      gallery: { ...saved, isPublic: true },
    });
    expect(decision).toEqual({ kind: "invalid-name" });
  });

  it("blocks the whole save when the gallery is invalid", () => {
    const decision = decideSettingsSave({
      ...base,
      name: "Acme Inc",
      gallery: { ...saved, websiteUrl: "not a url" },
    });
    expect(decision).toEqual({
      kind: "invalid-gallery",
      reason: "invalid-website",
    });
  });
});
