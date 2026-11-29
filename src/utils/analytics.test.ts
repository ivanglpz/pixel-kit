import { describe, expect, it } from "vitest";
import {
  buildAnalyticsRewrites,
  readAnalyticsConfig,
  resolvePosthogRegion,
} from "./analytics";

describe("readAnalyticsConfig", () => {
  it("disables analytics when the key is missing or blank", () => {
    expect(readAnalyticsConfig({ key: undefined, region: "eu" })).toBeNull();
    expect(readAnalyticsConfig({ key: "   ", region: undefined })).toBeNull();
  });

  it("enables analytics with the trimmed key and the region", () => {
    expect(readAnalyticsConfig({ key: " phc_abc ", region: "EU" })).toEqual({
      key: "phc_abc",
      region: "eu",
    });
  });
});

describe("resolvePosthogRegion", () => {
  it("falls back to us for unknown or missing values", () => {
    expect(resolvePosthogRegion(undefined)).toBe("us");
    expect(resolvePosthogRegion("asia")).toBe("us");
  });
});

describe("buildAnalyticsRewrites", () => {
  it("sends assets before the catch-all api route of the region", () => {
    const rewrites = buildAnalyticsRewrites("eu");
    expect(rewrites.map((rewrite) => rewrite.destination)).toEqual([
      "https://eu-assets.i.posthog.com/static/:path*",
      "https://eu-assets.i.posthog.com/array/:path*",
      "https://eu.i.posthog.com/:path*",
    ]);
  });
});
