import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { SeverityNumber } from "@opentelemetry/api-logs";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

type LogAttributes = Record<string, boolean | number | string>;
type LogLevel = "error" | "info";

const postHogLogs: {
  loggerProvider?: LoggerProvider;
  logger?: ReturnType<LoggerProvider["getLogger"]>;
  isConfigured: boolean;
} = { isConfigured: false };

export function configurePostHogLogs() {
  if (postHogLogs.isConfigured) return;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      if (!token) {
        // eslint-disable-next-line no-console -- Missing analytics configuration must warn without stopping the server.
        console.warn(
          "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
        );
      }
      if (!host) {
        // eslint-disable-next-line no-console -- Missing analytics configuration must warn without stopping the server.
        console.warn(
          "NEXT_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_HOST is configured",
        );
      }
    }
    return;
  }

  postHogLogs.loggerProvider = new LoggerProvider({
    resource: resourceFromAttributes({
      "service.name": "pixel-kit",
      "deployment.environment": process.env.NODE_ENV ?? "development",
    }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }),
      }),
    ],
  });
  postHogLogs.logger =
    postHogLogs.loggerProvider.getLogger("pixel-kit-posthog");
  postHogLogs.isConfigured = true;

  process.once("beforeExit", () => {
    void postHogLogs.loggerProvider?.shutdown().catch(() => undefined);
  });
}

export function emitPostHogLog(
  level: LogLevel,
  body: string,
  attributes: LogAttributes,
) {
  postHogLogs.logger?.emit({
    body,
    severityNumber:
      level === "error" ? SeverityNumber.ERROR : SeverityNumber.INFO,
    attributes,
  });
}
