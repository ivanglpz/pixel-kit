import type {
  AnalyticsEvent,
  AnalyticsEventProperties,
  EventArgs,
} from "./events";
import { readPosthogConfig } from "./adapters/posthog.config";
import type { AnalyticsCapability, AnalyticsClientAdapter } from "./types";
import {
  activeAnalytics,
  PUBLIC_ANALYTICS_ENV,
  resolveAnalytics,
} from "@/config/services";
import { AUTH_EVENT_COOKIE, parseAuthEvent } from "@/domain/oauth";
import { reportError } from "@/utils/report-error";
import Cookies from "js-cookie";

type ClientCapability = Extract<
  AnalyticsCapability,
  "track" | "identify" | "reset" | "pageview"
>;

interface ClientCell {
  state: ClientState;
  ready: Promise<void>;
}

interface AnalyticsCall {
  readonly capability: ClientCapability;
  readonly deliver: (adapter: AnalyticsClientAdapter) => void;
}

type ClientState =
  | { readonly kind: "idle" }
  | { readonly kind: "loading"; readonly pending: readonly AnalyticsCall[] }
  | {
      readonly kind: "ready";
      readonly adapters: readonly AnalyticsClientAdapter[];
    };

export type LoadAnalyticsAdapters = () => Promise<
  readonly AnalyticsClientAdapter[]
>;

export interface AnalyticsClient {
  readonly initAnalytics: () => Promise<void>;
  readonly track: <E extends AnalyticsEvent>(
    event: E,
    ...args: EventArgs<E>
  ) => void;
  readonly identifyUser: (userId: string) => void;
  readonly resetUser: () => void;
  readonly trackPageview: (path: string) => void;
}

function runSafely(label: string, run: () => void): boolean {
  try {
    run();
    return true;
  } catch (error) {
    reportError(`Analytics ${label} failed:`, error);
    return false;
  }
}

function deliverCall(
  adapters: readonly AnalyticsClientAdapter[],
  call: AnalyticsCall,
): void {
  adapters
    .filter((adapter) => adapter.capabilities[call.capability])
    .forEach((adapter) =>
      runSafely(call.capability, () => call.deliver(adapter)),
    );
}

function startAdapters(
  adapters: readonly AnalyticsClientAdapter[],
): readonly AnalyticsClientAdapter[] {
  return adapters.filter((adapter) => runSafely("init", () => adapter.init()));
}

function propertiesOf(
  args: readonly [] | readonly [AnalyticsEventProperties],
): AnalyticsEventProperties | null {
  return args.length === 0 ? null : args[0];
}

function buildClientPort(
  initAnalytics: () => Promise<void>,
  send: (call: AnalyticsCall) => void,
): AnalyticsClient {
  return {
    initAnalytics,
    track: (event, ...args) =>
      send({
        capability: "track",
        deliver: (adapter) => adapter.track(event, propertiesOf(args)),
      }),
    identifyUser: (userId) =>
      send({
        capability: "identify",
        deliver: (adapter) => adapter.identify(userId),
      }),
    resetUser: () =>
      send({ capability: "reset", deliver: (adapter) => adapter.reset() }),
    trackPageview: (path) =>
      send({
        capability: "pageview",
        deliver: (adapter) => adapter.pageview(path),
      }),
  };
}

function loadSafely(
  loadAdapters: LoadAnalyticsAdapters,
): Promise<readonly AnalyticsClientAdapter[]> {
  return loadAdapters().catch((error: unknown) => {
    reportError("Analytics adapters failed to load:", error);
    return [];
  });
}

export function createAnalyticsClient(
  loadAdapters: LoadAnalyticsAdapters,
): AnalyticsClient {
  const cell: { current: ClientCell } = {
    current: { state: { kind: "idle" }, ready: Promise.resolve() },
  };

  const send = (call: AnalyticsCall): void => {
    if (cell.current.state.kind === "loading") {
      cell.current = {
        ...cell.current,
        state: {
          kind: "loading",
          pending: [...cell.current.state.pending, call],
        },
      };
      return;
    }
    if (cell.current.state.kind === "ready")
      deliverCall(cell.current.state.adapters, call);
  };

  const finishLoading = (adapters: readonly AnalyticsClientAdapter[]) => {
    const started = startAdapters(adapters);
    const pending =
      cell.current.state.kind === "loading" ? cell.current.state.pending : [];
    cell.current = {
      ...cell.current,
      state: { kind: "ready", adapters: started },
    };
    pending.forEach((call) => deliverCall(started, call));
  };

  const initAnalytics = (): Promise<void> => {
    if (cell.current.state.kind !== "idle") return cell.current.ready;
    const ready = loadSafely(loadAdapters).then(finishLoading);
    cell.current = { state: { kind: "loading", pending: [] }, ready };
    return ready;
  };

  return buildClientPort(initAnalytics, send);
}

const CONFIG = activeAnalytics(resolveAnalytics(PUBLIC_ANALYTICS_ENV)).includes(
  "posthog",
)
  ? readPosthogConfig(PUBLIC_ANALYTICS_ENV)
  : null;

async function loadConfiguredAdapters(): Promise<
  readonly AnalyticsClientAdapter[]
> {
  if (CONFIG === null || typeof window === "undefined") return [];
  const { createPosthogAdapter } = await import("./adapters/posthog");
  return [createPosthogAdapter(CONFIG)];
}

const configuredClient = createAnalyticsClient(loadConfiguredAdapters);

export const { track, identifyUser, resetUser, trackPageview } =
  configuredClient;

export function initAnalytics(): void {
  void configuredClient.initAnalytics();
}

export function trackPendingAuthEvent(): void {
  const pending = parseAuthEvent(Cookies.get(AUTH_EVENT_COOKIE));
  if (pending === null) return;
  Cookies.remove(AUTH_EVENT_COOKIE);
  track(pending.event, { method: pending.method });
}
