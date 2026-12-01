import { describe, expect, it } from "vitest";
import { ASSET_MAX_BYTES } from "./assets";
import {
  firstOptimizationStep,
  fitWithinSide,
  keepsOriginalWithoutEncoding,
  nextOptimizationStep,
  OPTIMIZED_MAX_SIDE,
  OPTIMIZED_MIN_QUALITY,
  OPTIMIZED_MIN_SIDE,
  OPTIMIZED_START_QUALITY,
  prefersOriginal,
  remoteImageName,
  type OptimizationStep,
  type SourceImage,
} from "./image-optimization";

function source(overrides: Partial<SourceImage>): SourceImage {
  return {
    mimeType: "image/jpeg",
    sizeBytes: 200_000,
    size: { width: 1200, height: 800 },
    ...overrides,
  };
}

function lastStep(step: OptimizationStep): OptimizationStep {
  const next = nextOptimizationStep(step);
  return next === null ? step : lastStep(next);
}

describe("fitWithinSide", () => {
  it("keeps images that already fit", () => {
    expect(fitWithinSide({ width: 800, height: 600 }, 2048)).toEqual({
      width: 800,
      height: 600,
    });
  });

  it("scales the longest side down and keeps the aspect ratio", () => {
    expect(fitWithinSide({ width: 6000, height: 4000 }, 2048)).toEqual({
      width: 2048,
      height: 1365,
    });
    expect(fitWithinSide({ width: 3000, height: 9000 }, 2048)).toEqual({
      width: 683,
      height: 2048,
    });
  });
});

describe("optimization steps", () => {
  it("starts at the max side and the start quality", () => {
    expect(firstOptimizationStep({ width: 4096, height: 2048 })).toEqual({
      size: { width: OPTIMIZED_MAX_SIDE, height: 1024 },
      quality: OPTIMIZED_START_QUALITY,
    });
  });

  it("lowers quality first, never below the minimum, before shrinking", () => {
    const first = firstOptimizationStep({ width: 1000, height: 1000 });
    const second = nextOptimizationStep(first);
    expect(second?.size).toEqual(first.size);
    expect(second?.quality).toBeLessThan(first.quality);

    const atMinQuality = { ...first, quality: OPTIMIZED_MIN_QUALITY };
    const shrunk = nextOptimizationStep(atMinQuality);
    expect(shrunk?.quality).toBe(OPTIMIZED_MIN_QUALITY);
    expect(shrunk?.size.width).toBeLessThan(first.size.width);
  });

  it("stops before the longest side drops under the minimum", () => {
    const end = lastStep(firstOptimizationStep({ width: 2048, height: 1024 }));
    expect(Math.max(end.size.width, end.size.height)).toBeGreaterThanOrEqual(
      OPTIMIZED_MIN_SIDE,
    );
    expect(nextOptimizationStep(end)).toBeNull();
  });
});

describe("choosing the original", () => {
  it("keeps a GIF that fits without re-encoding, so animation survives", () => {
    expect(
      keepsOriginalWithoutEncoding(source({ mimeType: "image/gif" })),
    ).toBe(true);
    expect(
      keepsOriginalWithoutEncoding(source({ mimeType: "image/png" })),
    ).toBe(false);
    expect(
      keepsOriginalWithoutEncoding(
        source({ mimeType: "image/gif", sizeBytes: ASSET_MAX_BYTES + 1 }),
      ),
    ).toBe(false);
    expect(
      keepsOriginalWithoutEncoding(
        source({ mimeType: "image/gif", size: { width: 3000, height: 100 } }),
      ),
    ).toBe(false);
  });

  it("prefers the original only when it fits and is not bigger than the WebP", () => {
    expect(prefersOriginal(source({ sizeBytes: 90_000 }), 120_000)).toBe(true);
    expect(prefersOriginal(source({ sizeBytes: 300_000 }), 120_000)).toBe(
      false,
    );
    expect(
      prefersOriginal(
        source({ sizeBytes: 90_000, size: { width: 5000, height: 3000 } }),
        120_000,
      ),
    ).toBe(false);
    expect(
      prefersOriginal(
        source({ sizeBytes: ASSET_MAX_BYTES + 1 }),
        ASSET_MAX_BYTES + 2,
      ),
    ).toBe(false);
  });
});

describe("remoteImageName", () => {
  it("uses the given name when there is one", () => {
    expect(
      remoteImageName(new URL("https://example.com/a.png"), " Hero "),
    ).toBe("Hero");
  });

  it("falls back to the decoded file name, then to a default", () => {
    expect(
      remoteImageName(
        new URL("https://example.com/x/concert%20crowd.jpg"),
        null,
      ),
    ).toBe("concert crowd.jpg");
    expect(remoteImageName(new URL("https://example.com/"), null)).toBe(
      "image",
    );
  });

  it("caps the name length", () => {
    const longName = "a".repeat(140);
    expect(
      remoteImageName(new URL(`https://example.com/${longName}`), null),
    ).toHaveLength(100);
  });
});
