import {
  getCurrentPage,
  isPagePending,
  type DocumentState,
  type PageState,
  type StoredNode,
} from "../document";
import type { ComponentCaches } from "./caches";
import { buildComponentIndex, type ComponentIndex } from "./index-components";
import { resolveInstance, type ResolvedInstance } from "./resolve-instance";

export interface ViewEntry {
  readonly resolved: readonly ResolvedInstance[];
  readonly view: PageState;
}

function instancesOn(
  caches: ComponentCaches,
  page: PageState,
): readonly StoredNode[] {
  const cached = caches.instances.get(page.nodes);
  if (cached !== undefined) return cached;
  const instances = Object.values(page.nodes).filter(
    (node) => node.kind === "INSTANCE",
  );
  caches.instances.set(page.nodes, instances);
  return instances;
}

function hostView(
  caches: ComponentCaches,
  instance: StoredNode,
  resolved: ResolvedInstance,
): StoredNode {
  const cached = caches.hosts.get(resolved);
  if (cached !== undefined) return cached;
  const root = resolved.nodes[resolved.rootId];
  const host: StoredNode = {
    ...instance,
    children: root === undefined ? instance.children : root.children,
  };
  caches.hosts.set(resolved, host);
  return host;
}

function hasSameResults(
  left: readonly ResolvedInstance[],
  right: readonly ResolvedInstance[],
): boolean {
  return (
    left.length === right.length &&
    left.every((result, index) => result === right[index])
  );
}

function expand(
  caches: ComponentCaches,
  page: PageState,
  instances: readonly StoredNode[],
  resolved: readonly ResolvedInstance[],
): PageState {
  const entries = instances.flatMap((instance, index) => {
    const result = resolved[index];
    if (result === undefined) return [];
    const children = Object.values(result.nodes).filter(
      (node) => node.id !== result.rootId,
    );
    return [
      [instance.id, hostView(caches, instance, result)] as const,
      ...children.map((node) => [node.id, node] as const),
    ];
  });
  return {
    ...page,
    nodes: { ...page.nodes, ...Object.fromEntries(entries) },
  };
}

export function viewPage(page: PageState, index: ComponentIndex): PageState {
  if (isPagePending(page)) return page;
  const instances = instancesOn(index.caches, page);
  if (instances.length === 0) return page;
  const resolved = instances.map((instance) =>
    resolveInstance(index, page, instance),
  );
  const cached = index.caches.views.get(page);
  if (cached !== undefined && hasSameResults(cached.resolved, resolved)) {
    return cached.view;
  }
  const view = expand(index.caches, page, instances, resolved);
  index.caches.views.set(page, { resolved, view });
  return view;
}

export function getCurrentViewPage(
  doc: DocumentState,
  caches: ComponentCaches,
): PageState | null {
  const page = getCurrentPage(doc);
  return page === null
    ? null
    : viewPage(page, buildComponentIndex(doc, caches));
}

export function instanceIdsOn(
  caches: ComponentCaches,
  page: PageState | null,
): readonly string[] {
  return page === null ? [] : instancesOn(caches, page).map((node) => node.id);
}
