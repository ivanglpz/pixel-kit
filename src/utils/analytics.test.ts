import { describe, expect, it } from "vitest";
import {
  buildAnalyticsRewrites,
  buildServerCapture,
  readAnalyticsConfig,
  resolvePosthogRegion,
} from "./analytics";

describe("readAnalyticsConfig", () => {
  it("disables analytics when the token is missing or blank", () => {
    expect(
      readAnalyticsConfig({
        token: undefined,
        host: undefined,
        nodeEnv: "production",
      }),
    ).toBeNull();
    expect(
      readAnalyticsConfig({
        token: "   ",
        host: undefined,
        nodeEnv: "production",
      }),
    ).toBeNull();
  });

  it("disables analytics outside production even with a token", () => {
    expect(
      readAnalyticsConfig({
        token: "phc_abc",
        host: undefined,
        nodeEnv: "development",
      }),
    ).toBeNull();
    expect(
      readAnalyticsConfig({
        token: "phc_abc",
        host: undefined,
        nodeEnv: "test",
      }),
    ).toBeNull();
    expect(
      readAnalyticsConfig({
        token: "phc_abc",
        host: undefined,
        nodeEnv: undefined,
      }),
    ).toBeNull();
  });

  it("enables analytics with the trimmed token and the host region", () => {
    expect(
      readAnalyticsConfig({
        token: " phc_abc ",
        host: "https://eu.i.posthog.com",
        nodeEnv: "production",
      }),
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

describe("buildServerCapture", () => {
  it("posts the event to the capture endpoint of the region as the user", () => {
    const capture = buildServerCapture(
      { token: "phc_abc", region: "eu" },
      "mcp_connected",
      "user-1",
      new Date("2026-11-29T12:00:00.000Z"),
    );
    expect(capture).toEqual({
      url: "https://eu.i.posthog.com/i/v0/e/",
      body: {
        api_key: "phc_abc",
        event: "mcp_connected",
        distinct_id: "user-1",
        timestamp: "2026-11-29T12:00:00.000Z",
        properties: { app: "pixel-kit" },
      },
    });
  });

  it("builds the us capture url", () => {
    const capture = buildServerCapture(
      { token: "phc_abc", region: "us" },
      "mcp_connected",
      "user-1",
      new Date(0),
    );
    expect(capture.url).toBe("https://us.i.posthog.com/i/v0/e/");
  });
});
