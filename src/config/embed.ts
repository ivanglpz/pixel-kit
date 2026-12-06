export const EMBED_LINK_TTL_SECONDS = 900;

const SELF_SOURCE = "'self'";
const ORIGIN_PATTERN =
  /^https:\/\/(?:\*\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*(?::\d{1,5})?$/i;

export function frameAncestorsDirective(origins: readonly string[]): string {
  const allowed = origins.filter((origin) => ORIGIN_PATTERN.test(origin));
  return ["frame-ancestors", SELF_SOURCE, ...new Set(allowed)].join(" ");
}
