import { describe, expect, it } from "vitest";
import {
  IMAGE_MIN_QUALITY,
  IMAGE_QUALITY,
  canHaveAlpha,
  countGifFrames,
  encodeTypesFor,
  fitWithin,
  hasTransparentPixel,
  nextAttempt,
  renameForType,
  shouldKeepOriginal,
} from "./image-optimize";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp", "image/gif"];

describe("fitWithin", () => {
  it("scales the longest side down to the limit keeping the ratio", () => {
    expect(fitWithin({ width: 6000, height: 4000 }, 2560)).toEqual({
      width: 2560,
      height: 1707,
    });
    expect(fitWithin({ width: 3000, height: 5120 }, 2560)).toEqual({
      width: 1500,
      height: 2560,
    });
  });

  it("never upscales a smaller image", () => {
    const size = { width: 800, height: 600 };
    expect(fitWithin(size, 2560)).toBe(size);
  });
});

describe("encodeTypesFor", () => {
  it("prefers WebP and falls back to PNG when the image has transparency", () => {
    expect(encodeTypesFor(true)).toEqual(["image/webp", "image/png"]);
  });

  it("prefers WebP and falls back to JPEG for opaque images", () => {
    expect(encodeTypesFor(false)).toEqual(["image/webp", "image/jpeg"]);
  });
});

describe("canHaveAlpha", () => {
  it("treats PNG, WebP and GIF as possibly transparent and JPEG as opaque", () => {
    expect(canHaveAlpha("image/png")).toBe(true);
    expect(canHaveAlpha("image/webp")).toBe(true);
    expect(canHaveAlpha("image/gif")).toBe(true);
    expect(canHaveAlpha("image/jpeg")).toBe(false);
  });
});

describe("hasTransparentPixel", () => {
  it("detects any alpha below 255", () => {
    expect(
      hasTransparentPixel(Uint8ClampedArray.from([0, 0, 0, 255, 9, 9, 9, 128])),
    ).toBe(true);
  });

  it("is false for fully opaque pixels", () => {
    expect(
      hasTransparentPixel(Uint8ClampedArray.from([1, 2, 3, 255, 4, 5, 6, 255])),
    ).toBe(false);
  });
});

describe("countGifFrames", () => {
  const frame = [0x21, 0xf9, 0x04, 0x01, 0x0a, 0x00, 0x00, 0x00];

  it("counts one frame for a static GIF", () => {
    expect(countGifFrames(Uint8Array.from([0x47, 0x49, 0x46, ...frame]))).toBe(
      1,
    );
  });

  it("counts a first frame that follows a palette ending in a non-zero byte", () => {
    const paletteTail = [0x12, 0x34, 0x56];
    expect(
      countGifFrames(Uint8Array.from([...paletteTail, ...frame, ...frame])),
    ).toBe(2);
  });

  it("counts every graphic control block of an animated GIF", () => {
    expect(
      countGifFrames(Uint8Array.from([...frame, ...frame, ...frame])),
    ).toBe(3);
  });
});

describe("nextAttempt", () => {
  const base = { width: 2560, height: 1440 };

  it("lowers lossy quality in small steps before shrinking", () => {
    const next = nextAttempt({ scale: 1, quality: IMAGE_QUALITY }, true, base);
    expect(next?.scale).toBe(1);
    expect(next?.quality).toBeCloseTo(IMAGE_QUALITY - 0.05);
  });

  it("never goes under the minimum quality and shrinks instead", () => {
    const next = nextAttempt(
      { scale: 1, quality: IMAGE_MIN_QUALITY },
      true,
      base,
    );
    expect(next).toEqual({ scale: 0.85, quality: IMAGE_MIN_QUALITY });
  });

  it("shrinks lossless formats without touching quality", () => {
    const next = nextAttempt({ scale: 1, quality: IMAGE_QUALITY }, false, base);
    expect(next).toEqual({ scale: 0.85, quality: IMAGE_QUALITY });
  });

  it("gives up once the image would get too small", () => {
    expect(
      nextAttempt({ scale: 0.13, quality: IMAGE_MIN_QUALITY }, true, base),
    ).toBeNull();
  });
});

describe("shouldKeepOriginal", () => {
  const optimized = {
    size: 300_000,
    type: "image/webp",
    width: 2000,
    height: 1000,
  };
  const limits = {
    acceptedTypes: ACCEPTED,
    maxSide: 2560,
    maxBytes: 1_048_576,
  };

  it("keeps an already lighter original", () => {
    expect(
      shouldKeepOriginal({
        ...limits,
        optimized,
        original: {
          size: 200_000,
          type: "image/jpeg",
          width: 2000,
          height: 1000,
        },
      }),
    ).toBe(true);
  });

  it("uses the optimized file when it is lighter", () => {
    expect(
      shouldKeepOriginal({
        ...limits,
        optimized,
        original: {
          size: 900_000,
          type: "image/png",
          width: 2000,
          height: 1000,
        },
      }),
    ).toBe(false);
  });

  it("never keeps an original that is too big in pixels or bytes", () => {
    const small = { ...optimized, size: 1 };
    expect(
      shouldKeepOriginal({
        ...limits,
        optimized: { ...optimized, size: 2_000_000 },
        original: { ...small, width: 4000 },
      }),
    ).toBe(false);
    expect(
      shouldKeepOriginal({
        ...limits,
        maxBytes: 100,
        optimized: { ...optimized, size: 90 },
        original: { ...small, size: 200 },
      }),
    ).toBe(false);
  });

  it("never keeps a type the server does not accept", () => {
    expect(
      shouldKeepOriginal({
        ...limits,
        optimized,
        original: { size: 10, type: "image/bmp", width: 10, height: 10 },
      }),
    ).toBe(false);
  });
});

describe("renameForType", () => {
  it("swaps the extension for the encoded type", () => {
    expect(renameForType("photo.final.PNG", "image/webp")).toBe(
      "photo.final.webp",
    );
    expect(renameForType("scan", "image/jpeg")).toBe("scan.jpg");
  });
});
