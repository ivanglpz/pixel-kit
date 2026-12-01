import { describe, expect, it } from "vitest";
import {
  pickOnboardingTemplates,
  SHOWCASE_DESIGNS,
  type ShowcaseDesign,
} from "./showcase";

function design(slug: string, projectId: string | null): ShowcaseDesign {
  return {
    slug,
    projectId,
    title: slug,
    kind: "website",
    width: 1440,
    height: 900,
  };
}

describe("pickOnboardingTemplates", () => {
  it("offers four designs that can be copied, in gallery order", () => {
    const picked = pickOnboardingTemplates(SHOWCASE_DESIGNS, 4);

    expect(picked).toHaveLength(4);
    expect(picked.map((item) => item.slug)).toEqual(
      SHOWCASE_DESIGNS.filter((item) => item.projectId !== null)
        .slice(0, 4)
        .map((item) => item.slug),
    );
  });

  it("skips designs without a public project", () => {
    const picked = pickOnboardingTemplates(
      [design("a", null), design("b", "id-b"), design("c", "id-c")],
      4,
    );

    expect(picked.map((item) => item.projectId)).toEqual(["id-b", "id-c"]);
  });

  it("returns what there is when fewer are available", () => {
    expect(pickOnboardingTemplates([design("a", "id-a")], 4)).toHaveLength(1);
    expect(pickOnboardingTemplates([design("a", null)], 4)).toEqual([]);
  });
});
