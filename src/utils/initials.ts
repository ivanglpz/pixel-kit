const NO_NAME_INITIAL = "?";

export function getInitials(fullName: string | null): string {
  if (fullName === null) return NO_NAME_INITIAL;
  const initials = fullName
    .split(/\s+/)
    .filter((word) => word !== "")
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
  return initials === "" ? NO_NAME_INITIAL : initials;
}
