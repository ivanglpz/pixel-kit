import { describe, expect, it } from "vitest";
import { createAnalyticsClient } from "./client";
import { captureWithAdapters } from "./server";
import type {
  AnalyticsCapabilities,
  AnalyticsClientAdapter,
  AnalyticsServerAdapter,
} from "./types";

export type ServerResponseMode = "ok" | "error" | "timeout";

export interface RecordedAnalyticsCall {
  readonly kind: "track" | "identify" | "reset" | "pageview" | "server";
  readonly name: string;
  readonly payload: unknown;
}

export interface AnalyticsContractSubject {
  readonly client: AnalyticsClientAdapter;
  readonly server: AnalyticsServerAdapter;
  readonly calls: () => readonly RecordedAnalyticsCall[];
}

export interface RecordingAdapter {
  readonly adapter: AnalyticsClientAdapter;
  readonly calls: () => readonly RecordedAnalyticsCall[];
}

const NO_CAPABILITIES: AnalyticsCapabilities = {
  track: false,
  identify: false,
  reset: false,
  pageview: false,
  sessionRecording: false,
  serverCapture: false,
};

const ALL_CAPABILITIES: AnalyticsCapabilities = {
  track: true,
  identify: true,
  reset: true,
  pageview: true,
  sessionRecording: false,
  serverCapture: false,
};

const SERVER_CAPABILITIES: AnalyticsCapabilities = {
  ...NO_CAPABILITIES,
  serverCapture: true,
};

export function createRecordingAdapter(): RecordingAdapter {
  const log: { current: readonly RecordedAnalyticsCall[] } = { current: [] };
  const record = (call: RecordedAnalyticsCall) => {
    log.current = [...log.current, call];
  };
  return {
    adapter: {
      id: "ga4",
      capabilities: ALL_CAPABILITIES,
      init: () => undefined,
      track: (event, properties) =>
        record({ kind: "track", name: event, payload: properties }),
      identify: (userId) =>
        record({ kind: "identify", name: userId, payload: null }),
      reset: () => record({ kind: "reset", name: "reset", payload: null }),
      pageview: (path) =>
        record({ kind: "pageview", name: path, payload: null }),
    },
    calls: () => log.current,
  };
}

function callsOfKind(
  calls: readonly RecordedAnalyticsCall[],
  kind: RecordedAnalyticsCall["kind"],
): readonly RecordedAnalyticsCall[] {
  return calls.filter((call) => call.kind === kind);
}

function describeTrack(
  makeAdapter: (mode: ServerResponseMode) => AnalyticsContractSubject,
): void {
  it("sends a typed track call with its properties, and null without them", async () => {
    const subject = makeAdapter("ok");
    const port = createAnalyticsClient(async () => [subject.client]);
    await port.initAnalytics();

    port.track("member_invited", { role: "editor" });
    port.track("project_created");

    expect(callsOfKind(subject.calls(), "track")).toEqual([
      { kind: "track", name: "member_invited", payload: { role: "editor" } },
      { kind: "track", name: "project_created", payload: null },
    ]);
  });
}

function describeSkippedCapabilities(
  makeAdapter: (mode: ServerResponseMode) => AnalyticsContractSubject,
): void {
  it("skips every operation the adapter does not declare, without throwing or sending", async () => {
    const subject = makeAdapter("ok");
    const port = createAnalyticsClient(async () => [
      { ...subject.client, capabilities: NO_CAPABILITIES },
    ]);
    await port.initAnalytics();

    expect(() => {
      port.track("member_invited", { role: "editor" });
      port.identifyUser("user-1");
      port.resetUser();
      port.trackPageview("/projects");
    }).not.toThrow();
    await captureWithAdapters(
      [{ ...subject.server, capabilities: NO_CAPABILITIES }],
      "mcp_connected",
      "user-1",
      "203.0.113.7",
    );

    expect(subject.calls()).toEqual([]);
  });
}

function describeFanOut(
  makeAdapter: (mode: ServerResponseMode) => AnalyticsContractSubject,
): void {
  it("delivers every event to all the active adapters", async () => {
    const subject = makeAdapter("ok");
    const other = createRecordingAdapter();
    const port = createAnalyticsClient(async () => [
      subject.client,
      other.adapter,
    ]);
    await port.initAnalytics();

    port.track("selection_exported", { format: "png", count: 2 });

    const expected = {
      kind: "track",
      name: "selection_exported",
      payload: { format: "png", count: 2 },
    };
    expect(callsOfKind(subject.calls(), "track")).toEqual([expected]);
    expect(other.calls()).toEqual([expected]);
  });
}

function describeServerCapture(
  makeAdapter: (mode: ServerResponseMode) => AnalyticsContractSubject,
): void {
  it("captures a server event as the given user", async () => {
    const subject = makeAdapter("ok");

    await subject.server.capture(
      "mcp_connected",
      "user-1",
      "203.0.113.7",
      null,
    );

    expect(
      callsOfKind(subject.calls(), "server").map((call) => call.name),
    ).toEqual(["mcp_connected"]);
  });

  it("captures a typed server event with its properties through the port", async () => {
    const subject = makeAdapter("ok");

    await captureWithAdapters(
      [{ ...subject.server, capabilities: SERVER_CAPABILITIES }],
      "design_created",
      "user-1",
      "203.0.113.7",
      { source: "mcp" },
    );

    expect(
      callsOfKind(subject.calls(), "server").map((call) => call.name),
    ).toEqual(["design_created"]);
  });
}

function describeServerFailures(
  makeAdapter: (mode: ServerResponseMode) => AnalyticsContractSubject,
): void {
  it.each<ServerResponseMode>(["error", "timeout"])(
    "resolves a server capture without throwing on %s",
    async (mode) => {
      const subject = makeAdapter(mode);

      await expect(
        subject.server.capture("mcp_connected", "user-1", "203.0.113.7", null),
      ).resolves.toBeUndefined();
    },
  );
}

export function describeAnalyticsContract(
  name: string,
  makeAdapter: (mode: ServerResponseMode) => AnalyticsContractSubject,
): void {
  describe(`analytics contract: ${name}`, () => {
    describeTrack(makeAdapter);
    describeSkippedCapabilities(makeAdapter);
    describeFanOut(makeAdapter);
    describeServerCapture(makeAdapter);
    describeServerFailures(makeAdapter);
  });
}
