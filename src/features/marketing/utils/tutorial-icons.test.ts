import { describe, expect, it } from "vitest";
import { TUTORIAL_SLUGS } from "@/config/tutorials";
import { TUTORIAL_ICONS } from "./tutorial-icons";

describe("TUTORIAL_ICONS", () => {
  it("has an icon for every tutorial", () => {
    TUTORIAL_SLUGS.forEach((slug) => {
      expect(TUTORIAL_ICONS[slug]).toBeDefined();
    });
  });
});
