import { parseNodeAddress } from "../core/components/address";
import { buildComponentIndex } from "../core/components/index-components";
import { instanceLink, usageSummary } from "../core/components/library";
import { isOverridableProp, overridesAt } from "../core/components/overrides";
import type { OverridableProp } from "../core/components/types";
import { getCurrentPage, getNode } from "../core/document";
import type { EditorSnapshot } from "../core/session";

export type LayerComponentRole =
  | "none"
  | "component"
  | "instance"
  | "broken-instance"
  | "instance-child";

const OVERRIDE_PROPS_SEPARATOR = ",";

export function selectLayerComponentRole(
  snapshot: EditorSnapshot,
  nodeId: string,
): LayerComponentRole {
  const address = parseNodeAddress(nodeId);
  if (address.kind === "instance-child") return "instance-child";
  const page = getCurrentPage(snapshot.doc);
  const node = page === null ? null : getNode(page, nodeId);
  if (node === null) return "none";
  if (node.kind === "INSTANCE") {
    const link = instanceLink(
      buildComponentIndex(snapshot.doc, snapshot.caches),
      node,
    );
    return link.kind === "linked" ? "instance" : "broken-instance";
  }
  const role = node.props.component;
  return role !== null && role.status === "active" ? "component" : "none";
}

function overridePropsOf(
  snapshot: EditorSnapshot,
  nodeId: string,
): readonly OverridableProp[] {
  const address = parseNodeAddress(nodeId);
  const instanceId =
    address.kind === "stored" ? address.id : address.instanceId;
  const page = getCurrentPage(snapshot.doc);
  const instance = page === null ? null : getNode(page, instanceId);
  const ref = instance === null ? null : instance.props.instance;
  if (ref === null) return [];
  const overrides =
    address.kind === "stored"
      ? ref.overrides
      : overridesAt(ref.overrides, address.path);
  return overrides.map((override) => override.prop);
}

export function selectLayerOverrideProps(
  snapshot: EditorSnapshot,
  nodeId: string,
): string {
  return overridePropsOf(snapshot, nodeId).join(OVERRIDE_PROPS_SEPARATOR);
}

export function parseOverrideProps(key: string): readonly OverridableProp[] {
  return key.split(OVERRIDE_PROPS_SEPARATOR).filter(isOverridableProp);
}

export function selectComponentIdOf(
  snapshot: EditorSnapshot,
  instanceId: string,
): string | null {
  const page = getCurrentPage(snapshot.doc);
  const node = page === null ? null : getNode(page, instanceId);
  const ref = node === null ? null : node.props.instance;
  return ref === null ? null : ref.componentId;
}

export function selectUsageInstances(
  snapshot: EditorSnapshot,
  nodeId: string,
): number {
  return usageSummary(
    buildComponentIndex(snapshot.doc, snapshot.caches),
    nodeId,
  ).instances;
}

export function selectUsagePages(
  snapshot: EditorSnapshot,
  nodeId: string,
): number {
  return usageSummary(
    buildComponentIndex(snapshot.doc, snapshot.caches),
    nodeId,
  ).pages;
}

export function selectPageHasComponents(
  snapshot: EditorSnapshot,
  pageId: string,
): boolean {
  const index = buildComponentIndex(snapshot.doc, snapshot.caches);
  return Object.values(index.components).some(
    (entry) => entry.pageId === pageId && entry.status === "active",
  );
}
