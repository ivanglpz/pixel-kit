import { describe, expect, it } from "vitest";
import { packPageShots, withTimeout, type PageShot } from "./page-shots";

function image(pageId: string, chars: number): PageShot {
  return {
    kind: "image",
    pageId,
    name: pageId,
    base64: "a".repeat(chars),
    width: 10,
    height: 10,
    warnings: [],
  };
}

describe("packPageShots", () => {
  it("keeps the images that fit and lists the rest as too-large", () => {
    const packed = packPageShots(
      [image("home", 40), image("pricing", 40), image("about", 10)],
      60,
    );
    expect(packed.images.map((shot) => shot.pageId)).toEqual(["home", "about"]);
    expect(packed.omitted).toEqual([
      {
        kind: "omitted",
        pageId: "pricing",
        name: "pricing",
        reason: "too-large",
      },
    ]);
  });

  it("passes through the pages that were already omitted", () => {
    const timeout: PageShot = {
      kind: "omitted",
      pageId: "slow",
      name: "slow",
      reason: "timeout",
    };
    expect(packPageShots([timeout], 60)).toEqual({
      images: [],
      omitted: [timeout],
    });
  });
});

describe("withTimeout", () => {
  it("returns the value when the work finishes in time", async () => {
    await expect(withTimeout(Promise.resolve("png"), 1_000)).resolves.toEqual({
      kind: "done",
      value: "png",
    });
  });

  it("returns timeout when the work takes longer", async () => {
    const never = new Promise<string>(() => undefined);
    await expect(withTimeout(never, 1)).resolves.toEqual({ kind: "timeout" });
  });
});
