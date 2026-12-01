import { readGuestEntry, type GuestEntry } from "@/domain/guest-entry";
import { isGuestImportId } from "@/domain/guest-import";

export type GuestSource =
  | { readonly kind: "template" }
  | { readonly kind: "remix"; readonly projectId: string };

export type GuestRoute =
  | {
      readonly kind: "project";
      readonly projectId: string;
      readonly entry: GuestEntry;
    }
  | {
      readonly kind: "create";
      readonly source: GuestSource;
      readonly entry: GuestEntry;
    }
  | { readonly kind: "list" };

type QueryValue = string | readonly string[] | undefined;

const PROJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

const GUEST_SESSION_PREFIX = "guest:";

const LIST_ROUTE: GuestRoute = { kind: "list" };

export function resolveGuestRoute(
  project: QueryValue,
  remix: QueryValue,
  from: QueryValue,
): GuestRoute {
  const entry = readGuestEntry(from);
  if (isGuestImportId(project)) {
    return { kind: "project", projectId: project, entry };
  }
  if (typeof remix === "string" && PROJECT_ID_PATTERN.test(remix)) {
    return {
      kind: "create",
      source: { kind: "remix", projectId: remix },
      entry,
    };
  }
  return LIST_ROUTE;
}

export function guestSessionId(projectId: string): string {
  return `${GUEST_SESSION_PREFIX}${projectId}`;
}

export function isGuestSource(value: unknown): value is GuestSource {
  if (typeof value !== "object" || value === null || !("kind" in value)) {
    return false;
  }
  if (value.kind === "template") return true;
  return (
    value.kind === "remix" &&
    "projectId" in value &&
    typeof value.projectId === "string" &&
    PROJECT_ID_PATTERN.test(value.projectId)
  );
}
