import type { NodeAddress } from "./types";

const SEPARATOR = ">";

export function parseNodeAddress(id: string): NodeAddress {
  const at = id.indexOf(SEPARATOR);
  if (at < 0) return { kind: "stored", id };
  return {
    kind: "instance-child",
    instanceId: id.slice(0, at),
    path: id.slice(at + 1),
  };
}

export function isInstanceChildId(id: string): boolean {
  return id.includes(SEPARATOR);
}

export function joinPath(path: string, childId: string): string {
  return path === "" ? childId : `${path}${SEPARATOR}${childId}`;
}

export function instanceChildId(instanceId: string, path: string): string {
  return prefixPath(instanceId, path);
}

export function pathSegments(path: string): readonly string[] {
  return path === "" ? [] : path.split(SEPARATOR);
}

export function lastPathSegment(path: string): string | null {
  return pathSegments(path).at(-1) ?? null;
}

export function rebasePath(path: string, prefix: string): string | null {
  if (prefix === "") return path;
  if (path === prefix) return "";
  return path.startsWith(`${prefix}${SEPARATOR}`)
    ? path.slice(prefix.length + SEPARATOR.length)
    : null;
}

export function prefixPath(prefix: string, path: string): string {
  if (prefix === "") return path;
  return path === "" ? prefix : `${prefix}${SEPARATOR}${path}`;
}
