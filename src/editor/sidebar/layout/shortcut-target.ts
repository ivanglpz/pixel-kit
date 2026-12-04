interface ElementLike {
  readonly tagName: string;
  readonly isContentEditable: boolean;
  readonly closest: (selector: string) => unknown;
}

const IGNORED_TAGS: readonly string[] = ["INPUT", "TEXTAREA", "SELECT"];

const IGNORED_ANCESTORS =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-modal="true"]';

function isElementLike(value: unknown): value is ElementLike {
  return (
    typeof value === "object" &&
    value !== null &&
    "tagName" in value &&
    "isContentEditable" in value &&
    "closest" in value &&
    typeof value.closest === "function"
  );
}

export function isIgnoredShortcutTarget(target: unknown): boolean {
  if (!isElementLike(target)) return false;
  return (
    target.isContentEditable ||
    IGNORED_TAGS.includes(target.tagName) ||
    target.closest(IGNORED_ANCESTORS) !== null
  );
}
