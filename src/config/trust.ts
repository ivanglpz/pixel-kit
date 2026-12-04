import type { Route } from "next";

export const SECURITY_PATH: Route = "/security";

export const SECURITY_CONTACT_PATH: Route = "/security/contact";

export const CONNECT_AI_PATH: Route = "/connect-ai";

export const PRIVACY_PATH: Route = "/privacy";

export const TERMS_PATH: Route = "/terms";

export const LOGIN_PATH: Route = "/login";

export const SECURITY_TXT_PATH = "/.well-known/security.txt";

export const SECURITY_TXT_ROUTE = "/security-txt";

export const SECURITY_TXT_VALID_DAYS = 365;

const MS_PER_DAY = 86_400_000;

export interface SecurityTxtInput {
  readonly siteUrl: string;
  readonly email: string;
  readonly now: Date;
}

export function buildSecurityTxt(input: SecurityTxtInput): string {
  const expires = new Date(
    input.now.getTime() + SECURITY_TXT_VALID_DAYS * MS_PER_DAY,
  );
  return [
    `Contact: mailto:${input.email}`,
    `Expires: ${expires.toISOString()}`,
    "Preferred-Languages: en, es",
    `Canonical: ${input.siteUrl}${SECURITY_TXT_PATH}`,
    `Policy: ${input.siteUrl}${SECURITY_CONTACT_PATH}`,
    "",
  ].join("\n");
}
