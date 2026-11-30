import {
  buildServerCapture,
  readAnalyticsConfig,
  type ServerAnalyticsEvent,
} from "@/utils/analytics";
import { reportError } from "@/utils/report-error";

const CAPTURE_TIMEOUT_MS = 2000;

export async function captureServerEvent(
  event: ServerAnalyticsEvent,
  distinctId: string,
): Promise<void> {
  const config = readAnalyticsConfig({
    token: process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    nodeEnv: process.env.NODE_ENV,
  });
  if (config === null) return;
  const capture = buildServerCapture(config, event, distinctId, new Date());
  try {
    const response = await fetch(capture.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(capture.body),
      signal: AbortSignal.timeout(CAPTURE_TIMEOUT_MS),
    });
    if (!response.ok) {
      reportError(`Analytics capture failed (${response.status}):`, event);
    }
  } catch (error) {
    reportError("Analytics capture failed:", event, error);
  }
}
