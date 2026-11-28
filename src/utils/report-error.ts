export function reportError(title: string, ...details: readonly unknown[]) {
  // eslint-disable-next-line no-console -- single reporting point; swap for the monitoring SDK here when error_monitoring is set
  console.error(title, ...details);
}
