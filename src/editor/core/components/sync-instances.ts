import {
  applyNodeChanges,
  getNode,
  getPage,
  isPagePending,
  type DocumentState,
  type NodeRecord,
} from "../document";
import { relayoutPage } from "../layout/relayout";
import type { ComponentCaches } from "./caches";
import { buildComponentIndex, type ComponentIndex } from "./index-components";
import { resolveInstance } from "./resolve-instance";

export interface InstanceSyncResult {
  readonly doc: DocumentState;
  readonly changed: readonly string[];
}

function resizedInstances(
  index: ComponentIndex,
  doc: DocumentState,
  pageId: string,
): readonly NodeRecord[] {
  const page = getPage(doc, pageId);
  if (page === null || isPagePending(page)) return [];
  return index.usages
    .filter((usage) => usage.pageId === pageId)
    .flatMap((usage) => {
      const node = getNode(page, usage.instanceId);
      if (node === null) return [];
      const resolved = resolveInstance(index, page, node);
      if (resolved.status !== "ok") return [];
      const root = resolved.nodes[resolved.rootId];
      if (root === undefined) return [];
      const { width, height } = root.props;
      if (width === node.props.width && height === node.props.height) {
        return [];
      }
      return [{ ...node, props: { ...node.props, width, height } }];
    });
}

export function syncPageInstances(
  doc: DocumentState,
  pageId: string,
  caches: ComponentCaches,
): InstanceSyncResult {
  const index = buildComponentIndex(doc, caches);
  const upserts = resizedInstances(index, doc, pageId);
  if (upserts.length === 0) return { doc, changed: [] };
  const resized = applyNodeChanges(doc, pageId, {
    upserts,
    removals: [],
    rootIds: null,
  });
  const ids = upserts.map((record) => record.id);
  const relaid = relayoutPage(resized, pageId, ids);
  return { doc: relaid.doc, changed: [...ids, ...relaid.moved] };
}

export function syncInstances(
  doc: DocumentState,
  caches: ComponentCaches,
): InstanceSyncResult {
  return doc.pages.reduce<InstanceSyncResult>(
    (current, page) => {
      const synced = syncPageInstances(current.doc, page.id, caches);
      return {
        doc: synced.doc,
        changed: [...current.changed, ...synced.changed],
      };
    },
    { doc, changed: [] },
  );
}
