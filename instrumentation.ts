export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { configurePostHogLogs } = await import("@/lib/posthog-logs");
    configurePostHogLogs();
  }
}
