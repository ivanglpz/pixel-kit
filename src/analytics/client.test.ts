import { afterEach, describe, expect, it, vi } from "vitest";
import { createAnalyticsClient } from "./client";
import { createRecordingAdapter } from "./contract";
import { captureServerEvent, captureWithAdapters } from "./server";

const sdkLoads = vi.hoisted(() => ({ current: 0 }));

vi.mock("posthog-js", () => {
  sdkLoads.current += 1;
  return { default: {} };
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("analytics without adapters (none)", () => {
  it("sends no request and never loads an SDK", async () => {
    const fetchSpy = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchSpy);
    const port = createAnalyticsClient(async () => []);
    await port.initAnalytics();

    port.track("member_invited", { role: "editor" });
    port.identifyUser("user-1");
    port.resetUser();
    port.trackPageview("/projects");
    await captureWithAdapters([], "mcp_connected", "user-1", "203.0.113.7");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(sdkLoads.current).toBe(0);
  });

  it("stays off with the default config outside production", async () => {
    const fetchSpy = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchSpy);
    const client = await import("./client");
    client.initAnalytics();
    await Promise.resolve();

    client.track("project_created");
    await captureServerEvent("mcp_connected", "user-1", "203.0.113.7");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(sdkLoads.current).toBe(0);
  });
});

function itDeliversInOrder(): void {
  it("delivers calls made while the adapters load, in order", async () => {
    const recording = createRecordingAdapter();
    const port = createAnalyticsClient(async () => [recording.adapter]);

    const ready = port.initAnalytics();
    port.track("logged_in", { method: "github" });
    port.identifyUser("user-1");
    await ready;

    expect(recording.calls()).toEqual([
      { kind: "track", name: "logged_in", payload: { method: "github" } },
      { kind: "identify", name: "user-1", payload: null },
    ]);
  });
}

function itDropsBeforeInit(): void {
  it("drops calls made before init, like the SDK did", async () => {
    const recording = createRecordingAdapter();
    const port = createAnalyticsClient(async () => [recording.adapter]);

    port.track("project_created");
    await port.initAnalytics();

    expect(recording.calls()).toEqual([]);
  });
}

function itSurvivesFailingAdapter(): void {
  it("keeps working when an adapter throws", async () => {
    const recording = createRecordingAdapter();
    const failing = {
      ...createRecordingAdapter().adapter,
      track: () => {
        throw new Error("boom");
      },
    };
    const errorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const port = createAnalyticsClient(async () => [
      failing,
      recording.adapter,
    ]);
    await port.initAnalytics();

    expect(() => port.track("project_created")).not.toThrow();
    expect(recording.calls()).toEqual([
      { kind: "track", name: "project_created", payload: null },
    ]);
    expect(errorSpy).toHaveBeenCalled();
  });
}

describe("analytics client", () => {
  itDeliversInOrder();
  itDropsBeforeInit();
  itSurvivesFailingAdapter();
});
