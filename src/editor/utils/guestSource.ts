export type GuestSource =
  | { readonly kind: "template" }
  | { readonly kind: "remix"; readonly projectId: string };

const PROJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

export function resolveGuestSource(
  remix: string | readonly string[] | undefined,
): GuestSource {
  if (typeof remix !== "string" || !PROJECT_ID_PATTERN.test(remix)) {
    return { kind: "template" };
  }
  return { kind: "remix", projectId: remix };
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
