import { describe, expect, it, vi } from "vitest";
import {
  describeAnalyticsContract,
  type RecordedAnalyticsCall,
  type ServerResponseMode,
} from "../contract";
import { captureWithAdapters } from "../server";
import { createPosthogAdapter } from "./posthog";
import {
  buildServerCapture,
  createPosthogServerAdapter,
} from "./posthog.server";

interface SdkState {
  readonly loaded: boolean;
  readonly distinctId: string;
  readonly calls: readonly RecordedAnalyticsCall[];
  readonly initOptions: unknown;
}

const sdk = vi.hoisted(() => {
  const state: { current: SdkState } = {
    current: {
      loaded: false,
      distinctId: "anonymous",
      calls: [],
      initOptions: null,
    },
  };
  const record = (call: RecordedAnalyticsCall) => {
    state.current = {
      ...state.current,
      calls: [...state.current.calls, call],
    };
  };
  const posthog = {
    get __loaded() {
      return state.current.loaded;
    },
    init: (_token: string, options: unknown) => {
      state.current = { ...state.current, loaded: true, initOptions: options };
    },
    register: () => undefined,
    capture: (name: string, ...rest: readonly unknown[]) =>
      record({
        kind: name === "$pageview" ? "pageview" : "track",
        name,
        payload: rest.length === 0 ? null : rest[0],
      }),
    get_distinct_id: () => state.current.distinctId,
    identify: (userId: string) => {
      state.current = { ...state.current, distinctId: userId };
      record({ kind: "identify", name: userId, payload: null });
    },
    reset: () => {
      state.current = { ...state.current, distinctId: "anonymous" };
      record({ kind: "reset", name: "reset", payload: null });
    },
  };
  return { state, record, posthog };
});

vi.mock("posthog-js", () => ({ default: sdk.posthog }));

const CONFIG = { token: "phc_abc", region: "us" } as const;

function fakeFetch(mode: ServerResponseMode): typeof fetch {
  return async (_input, init) => {
    const body: unknown = JSON.parse(String(init?.body));
    const event =
      typeof body === "object" && body !== null && "event" in body
        ? String(body.event)
        : "";
    sdk.record({ kind: "server", name: event, payload: body });
    if (mode === "timeout") {
      throw new DOMException("The operation timed out.", "TimeoutError");
    }
    return new Response(null, { status: mode === "ok" ? 200 : 500 });
  };
}

function makePosthog(mode: ServerResponseMode) {
  sdk.state.current = {
    loaded: false,
    distinctId: "anonymous",
    calls: [],
    initOptions: null,
  };
  return {
    client: createPosthogAdapter(CONFIG),
    server: createPosthogServerAdapter(CONFIG, {
      fetch: fakeFetch(mode),
      now: () => new Date("2026-11-29T12:00:00.000Z"),
    }),
    calls: (): readonly RecordedAnalyticsCall[] => sdk.state.current.calls,
  };
}

describeAnalyticsContract("posthog", makePosthog);

describe("posthog adapter", () => {
  it("drops calls until the SDK is initialised", () => {
    const subject = makePosthog("ok");

    subject.client.track("project_created", null);

    expect(subject.calls()).toEqual([]);
  });

  it("identifies a user only when the distinct id changes", () => {
    const subject = makePosthog("ok");
    subject.client.init();

    subject.client.identify("user-1");
    subject.client.identify("user-1");

    expect(subject.calls()).toEqual([
      { kind: "identify", name: "user-1", payload: null },
    ]);
  });

  it("posts the server event to the capture endpoint as the user", async () => {
    const subject = makePosthog("ok");

    await subject.server.capture(
      "mcp_connected",
      "user-1",
      "203.0.113.7",
      null,
    );

    expect(subject.calls()).toEqual([
      {
        kind: "server",
        name: "mcp_connected",
        payload: {
          api_key: "phc_abc",
          event: "mcp_connected",
          distinct_id: "user-1",
          timestamp: "2026-11-29T12:00:00.000Z",
          properties: { app: "pixel-kit", $ip: "203.0.113.7" },
        },
      },
    ]);
  });
});

describe("posthog server events", () => {
  it("sends design_created with its source next to the app and the ip", async () => {
    const subject = makePosthog("ok");

    await captureWithAdapters(
      [subject.server],
      "design_created",
      "user-1",
      "203.0.113.7",
      { source: "mcp" },
    );

    expect(subject.calls()).toEqual([
      {
        kind: "server",
        name: "design_created",
        payload: {
          api_key: "phc_abc",
          event: "design_created",
          distinct_id: "user-1",
          timestamp: "2026-11-29T12:00:00.000Z",
          properties: { source: "mcp", app: "pixel-kit", $ip: "203.0.113.7" },
        },
      },
    ]);
  });

  it("sends mcp_connected without extra properties", () => {
    const capture = buildServerCapture(
      CONFIG,
      "mcp_connected",
      "user-1",
      "203.0.113.7",
      null,
      new Date(0),
    );

    expect(capture.body.properties).toEqual({
      app: "pixel-kit",
      $ip: "203.0.113.7",
    });
  });
});

describe("posthog signals", () => {
  it("captures rage clicks on every element", () => {
    const subject = makePosthog("ok");
    subject.client.init();

    expect(sdk.state.current.initOptions).toMatchObject({ rageclick: true });
  });

  it("sends the client ip so geoip resolves the user location", () => {
    const capture = buildServerCapture(
      CONFIG,
      "mcp_connected",
      "user-1",
      "203.0.113.7",
      null,
      new Date(0),
    );

    expect(capture.body.properties).toHaveProperty("$ip", "203.0.113.7");
    expect(capture.body.properties).not.toHaveProperty("$geoip_disable");
  });
});

describe("buildServerCapture", () => {
  it("posts the event to the capture endpoint of the region as the user", () => {
    const capture = buildServerCapture(
      { token: "phc_abc", region: "eu" },
      "mcp_connected",
      "user-1",
      "203.0.113.7",
      null,
      new Date("2026-11-29T12:00:00.000Z"),
    );
    expect(capture).toEqual({
      url: "https://eu.i.posthog.com/i/v0/e/",
      body: {
        api_key: "phc_abc",
        event: "mcp_connected",
        distinct_id: "user-1",
        timestamp: "2026-11-29T12:00:00.000Z",
        properties: { app: "pixel-kit", $ip: "203.0.113.7" },
      },
    });
  });

  it("builds the us capture url", () => {
    const capture = buildServerCapture(
      { token: "phc_abc", region: "us" },
      "mcp_connected",
      "user-1",
      "203.0.113.7",
      null,
      new Date(0),
    );
    expect(capture.url).toBe("https://us.i.posthog.com/i/v0/e/");
  });
});
