import { describe, expect, it } from "vitest";
import { en } from "./en";

const DESIGN_IDS = ["brand", "coffee", "mobile"] as const;

const LAYER_KEYS = ["button", "cover", "headline", "intro", "nav", "root"];

describe("en messages", () => {
  it("describes every hero design with texts, pages and layers", () => {
    const { designs } = en.landing.mock;

    expect(Object.keys(designs).toSorted()).toEqual(DESIGN_IDS);
    DESIGN_IDS.forEach((id) => {
      expect(Object.keys(designs[id].layers).toSorted()).toEqual(LAYER_KEYS);
      expect(Object.keys(designs[id].pages)).toHaveLength(3);
      expect(designs[id].headline.length).toBeGreaterThan(0);
    });
  });
});
