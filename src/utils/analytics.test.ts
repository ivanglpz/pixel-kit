import { describe, expect, it } from "vitest";
import {
  buildAnalyticsRewrites,
  readAnalyticsConfig,
  resolvePosthogRegion,
} from "./analytics";

const config = (
  token: string | undefined,
  nodeEnv: string | undefined,
  host: string | undefined = undefined,
) => readAnalyticsConfig({ token, host, nodeEnv });

describe("readAnalyticsConfig", () => {
  it("disables analytics when the token is missing or blank", () => {
    expect(config(undefined, "production")).toBeNull();
    expect(config("   ", "production")).toBeNull();
  });

  it("disables analytics outside production even with a token", () => {
    expect(config("phc_abc", "development")).toBeNull();
    expect(config("phc_abc", "test")).toBeNull();
    expect(config("phc_abc", undefined)).toBeNull();
  });

  it("enables analytics with the trimmed token and the host region", () => {
    expect(
      config(" phc_abc ", "production", "https://eu.i.posthog.com"),
    ).toEqual({ token: "phc_abc", region: "eu" });
  });
});

describe("resolvePosthogRegion", () => {
  it("reads eu from the eu hosts", () => {
    expect(resolvePosthogRegion("https://eu.i.posthog.com")).toBe("eu");
    expect(resolvePosthogRegion("https://EU.posthog.com/")).toBe("eu");
  });

  it("falls back to us for us, unknown or missing hosts", () => {
    expect(resolvePosthogRegion("https://us.i.posthog.com")).toBe("us");
    expect(resolvePosthogRegion("https://example.com/eu.posthog.com")).toBe(
      "us",
    );
    expect(resolvePosthogRegion(undefined)).toBe("us");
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

  it("keeps the locale handling so /ingest matches without a locale prefix", () => {
    const rewrites = buildAnalyticsRewrites("us");
    expect(rewrites.every((rewrite) => !("locale" in rewrite))).toBe(true);
  });
});
