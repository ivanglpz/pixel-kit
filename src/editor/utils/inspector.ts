import { NODE_KINDS, type NodeKind } from "../core/types";

const RADIUS_KINDS: readonly NodeKind[] = ["FRAME", "IMAGE"];

function isNodeKind(value: string): value is NodeKind {
  return NODE_KINDS.some((kind) => kind === value);
}

export function splitKindsKey(kindsKey: string): readonly NodeKind[] {
  return kindsKey.split(",").filter(isNodeKind);
}

export function hasCornerRadius(kinds: readonly NodeKind[]): boolean {
  return kinds.length > 0 && kinds.every((kind) => RADIUS_KINDS.includes(kind));
}
