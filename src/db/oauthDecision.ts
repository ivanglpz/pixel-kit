import { requestOrigin, type OriginHeaders } from "@/domain/oauth";
import { isRecord } from "@/editor/document";
import { approveAuthorization, denyAuthorization } from "./mcpOAuth";
import { hostOf, logOAuthStep } from "./oauthLog";

export type DecisionResponse =
  | { readonly status: 200; readonly redirectTo: string }
  | { readonly status: 400 | 403; readonly error: string };

function readStringRecord(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, entry]) =>
      typeof entry === "string" ? [[key, entry]] : [],
    ),
  );
}

function readStringList(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

function readOrganizationId(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function decideAuthorization(
  userId: string,
  headers: OriginHeaders,
  body: unknown,
): Promise<DecisionResponse> {
  const origin = requestOrigin(headers);
  if (origin === null || !isRecord(body)) {
    return { status: 400, error: "Invalid request" };
  }
  const raw = readStringRecord(body.params);
  const outcome =
    body.decision === "allow"
      ? await approveAuthorization(userId, {
          raw,
          origin,
          organizationId: readOrganizationId(body.organizationId),
          chosenScopes: readStringList(body.scopes),
          now: new Date(),
        })
      : await denyAuthorization(raw, origin);
  const decision = body.decision === "allow" ? "allow" : "deny";
  if (outcome.kind === "redirect") {
    logOAuthStep("decision", {
      decision,
      result: "redirect",
      redirectHost: hostOf(outcome.url),
    });
    return { status: 200, redirectTo: outcome.url };
  }
  if (outcome.kind === "organization-not-allowed") {
    logOAuthStep("decision", {
      decision,
      result: "organization-not-allowed",
    });
    return { status: 403, error: "Organization not allowed" };
  }
  logOAuthStep("decision", { decision, result: "client-error" });
  return { status: 400, error: "Invalid authorization request" };
}
