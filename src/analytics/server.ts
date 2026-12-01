import { readPosthogConfig } from "./adapters/posthog.config";
import { createPosthogServerAdapter } from "./adapters/posthog.server";
import type { ServerAnalyticsEvent } from "./events";
import type { AnalyticsServerAdapter } from "./types";
import {
  activeAnalytics,
  readServiceEnv,
  resolveAnalytics,
} from "@/config/services";
import { reportError } from "@/utils/report-error";

export async function captureWithAdapters(
  adapters: readonly AnalyticsServerAdapter[],
  event: ServerAnalyticsEvent,
  distinctId: string,
  clientIp: string | null,
): Promise<void> {
  await Promise.all(
    adapters
      .filter((adapter) => adapter.capabilities.serverCapture)
      .map((adapter) =>
        adapter.capture(event, distinctId, clientIp).catch((error: unknown) => {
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

export function captureServerEvent(
  event: ServerAnalyticsEvent,
  distinctId: string,
  clientIp: string | null,
): Promise<void> {
  return captureWithAdapters(
    configuredServerAdapters(),
    event,
    distinctId,
    clientIp,
  );
}
