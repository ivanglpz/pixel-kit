import { readPosthogConfig } from "./adapters/posthog.config";
import { createPosthogServerAdapter } from "./adapters/posthog.server";
import type {
  ServerAnalyticsEvent,
  ServerAnalyticsEventProperties,
  ServerEventArgs,
} from "./events";
import type { AnalyticsServerAdapter } from "./types";
import {
  activeAnalytics,
  readServiceEnv,
  resolveAnalytics,
} from "@/config/services";
import { reportError } from "@/utils/report-error";

function propertiesOf(
  args: readonly [] | readonly [ServerAnalyticsEventProperties],
): ServerAnalyticsEventProperties | null {
  return args.length === 0 ? null : args[0];
}

export async function captureWithAdapters<E extends ServerAnalyticsEvent>(
  adapters: readonly AnalyticsServerAdapter[],
  event: E,
  distinctId: string,
  clientIp: string | null,
  ...args: ServerEventArgs<E>
): Promise<void> {
  const properties = propertiesOf(args);
  await Promise.all(
    adapters
      .filter((adapter) => adapter.capabilities.serverCapture)
      .map((adapter) =>
        adapter
          .capture(event, distinctId, clientIp, properties)
          .catch((error: unknown) => {
            reportError(
              `Analytics capture failed (${adapter.id}):`,
              event,
              error,
            );
          }),
      ),
  );
}

function configuredServerAdapters(): readonly AnalyticsServerAdapter[] {
  const env = readServiceEnv();
  if (!activeAnalytics(resolveAnalytics(env)).includes("posthog")) return [];
  const config = readPosthogConfig(env);
  if (config === null) return [];
  return [
    createPosthogServerAdapter(config, {
      fetch: (input, init) => fetch(input, init),
      now: () => new Date(),
    }),
  ];
}

export function captureServerEvent<E extends ServerAnalyticsEvent>(
  event: E,
  distinctId: string,
  clientIp: string | null,
  ...args: ServerEventArgs<E>
): Promise<void> {
  return captureWithAdapters(
    configuredServerAdapters(),
    event,
    distinctId,
    clientIp,
    ...args,
  );
}
