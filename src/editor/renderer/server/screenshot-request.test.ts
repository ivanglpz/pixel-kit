import { describe, expect, it } from "vitest";
import { planRasterFrame } from "../raster-frame";
import { MAX_SCREENSHOT_SIDE, screenshotRequestOf } from "./screenshot-request";

const WIDE_PAGE = { left: 0, top: 0, right: 4096, bottom: 1024 };

describe("screenshotRequestOf", () => {
  it("caps the longest side at maxSide", () => {
    const request = screenshotRequestOf(["root"], { scale: 2, maxSide: 2048 });

    const frame = planRasterFrame(WIDE_PAGE, request);

    expect({ width: frame.width, height: frame.height }).toEqual({
      width: 2048,
      height: 512,
    });
  });

  it("keeps the scale when the result fits in maxSide", () => {
    const request = screenshotRequestOf(["root"], {
      scale: 0.25,
      maxSide: 2048,
    });

    const frame = planRasterFrame(WIDE_PAGE, request);

    expect({ width: frame.width, height: frame.height }).toEqual({
      width: 1024,
      height: 256,
    });
  });

  it("clamps scale and maxSide to the allowed range", () => {
    const request = screenshotRequestOf(["root"], { scale: 10, maxSide: 9000 });

    expect(request).toEqual({
      rootIds: ["root"],
      margin: 0,
      size: { kind: "content", pixelRatio: 2, maxSide: MAX_SCREENSHOT_SIDE },
    });
  });
});
