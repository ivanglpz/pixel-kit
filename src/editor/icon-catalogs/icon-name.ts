const SEPARATOR = ":";

export interface ParsedIconName {
  readonly catalogId: string | null;
  readonly name: string;
}

export function formatIconName(catalogId: string, name: string): string {
  return `${catalogId}${SEPARATOR}${name}`;
}

export function parseIconName(stored: string): ParsedIconName {
  const index = stored.indexOf(SEPARATOR);
  if (index <= 0 || index === stored.length - 1) {
    return { catalogId: null, name: stored };
  }
  return {
    catalogId: stored.slice(0, index),
    name: stored.slice(index + 1),
  };
}
