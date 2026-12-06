type LogValue = string | number | boolean | null;

const OAUTH_LOG_SCOPE = "oauth";

export function logOAuthStep(
  step: string,
  fields: Readonly<Record<string, LogValue>>,
): void {
  console.info(JSON.stringify({ scope: OAUTH_LOG_SCOPE, step, ...fields }));
}

export function pathOf(destination: string): string {
  return destination.replace(/\?.*$/, "");
}

export function hostOf(url: string): string {
  return URL.canParse(url) ? new URL(url).host : "unparsable";
}

export function errorCodeOf(url: string): string | null {
  return URL.canParse(url) ? new URL(url).searchParams.get("error") : null;
}
