import { createPosthogServerAdapter } from "./adapters/posthog.server";
import type { ServerAnalyticsEvent } from "./events";
import type { AnalyticsServerAdapter } from "./types";
import { readAnalyticsConfig } from "@/utils/analytics";
import { reportError } from "@/utils/report-error";

export async function captureWithAdapters(
  adapters: readonly AnalyticsServerAdapter[],
  event: ServerAnalyticsEvent,
  distinctId: string,
): Promise<void> {
  await Promise.all(
    adapters
      .filter((adapter) => adapter.capabilities.serverCapture)
      .map((adapter) =>
        adapter.capture(event, distinctId).catch((error: unknown) => {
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
  const config = readAnalyticsConfig({
    token: process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    nodeEnv: process.env.NODE_ENV,
  });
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
): Promise<void> {
  return captureWithAdapters(configuredServerAdapters(), event, distinctId);
}
