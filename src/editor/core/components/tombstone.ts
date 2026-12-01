import type { NodeRecord } from "../document";

export function isTombstone(node: NodeRecord): boolean {
  const role = node.props.component;
  return role !== null && role.status === "deleted";
}
