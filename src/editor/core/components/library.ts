import { getNode, type StoredNode } from "../document";
import {
  componentIdsOf,
  findComponent,
  findComponentSet,
  findVariant,
  instancesOf,
  type ComponentEntry,
  type ComponentIndex,
  type ComponentSetEntry,
} from "./index-components";

export interface LibraryItem {
  readonly id: string;
  readonly insertId: string;
  readonly pageId: string;
  readonly name: string;
  readonly group: string;
  readonly variantCount: number;
}

export interface LibraryGroup {
  readonly name: string;
  readonly items: readonly LibraryItem[];
}

export interface UsageSummary {
  readonly instances: number;
  readonly pages: number;
}

export type InstanceLink =
  | {
      readonly kind: "linked";
      readonly entry: ComponentEntry;
      readonly set: ComponentSetEntry | null;
    }
  | { readonly kind: "broken"; readonly tombstone: ComponentEntry | null };

function groupName(index: ComponentIndex, pageId: string, id: string): string {
  const page = index.pages[pageId];
  if (page === undefined) return "";
  const node = getNode(page, id);
  const parent =
    node === null || node.parentId === null
      ? null
      : getNode(page, node.parentId);
  return parent === null ? page.name : parent.props.label;
}

function setItem(
  index: ComponentIndex,
  set: ComponentSetEntry,
): LibraryItem | null {
  const fallback = findVariant(index, set.id, []);
  if (set.status !== "active" || fallback === null) return null;
  return {
    id: set.id,
    insertId: fallback.id,
    pageId: set.pageId,
    name: set.name,
    group: groupName(index, set.pageId, set.id),
    variantCount: set.variantIds.length,
  };
}

function componentItem(
  index: ComponentIndex,
  entry: ComponentEntry,
): LibraryItem | null {
  if (entry.status !== "active" || entry.setId !== null) return null;
  return {
    id: entry.id,
    insertId: entry.id,
    pageId: entry.pageId,
    name: entry.name,
    group: groupName(index, entry.pageId, entry.id),
    variantCount: 0,
  };
}

export function libraryItems(index: ComponentIndex): readonly LibraryItem[] {
  const cached = index.caches.library.get(index);
  if (cached !== undefined) return cached;
  const items = [
    ...Object.values(index.components).map((entry) =>
      componentItem(index, entry),
    ),
    ...Object.values(index.sets).map((set) => setItem(index, set)),
  ]
    .flatMap((item) => (item === null ? [] : [item]))
    .toSorted((first, second) => first.name.localeCompare(second.name));
  index.caches.library.set(index, items);
  return items;
}

export function filterLibrary(
  items: readonly LibraryItem[],
  query: string,
): readonly LibraryItem[] {
  const needle = query.trim().toLocaleLowerCase();
  if (needle === "") return items;
  return items.filter(
    (item) =>
      item.name.toLocaleLowerCase().includes(needle) ||
      item.group.toLocaleLowerCase().includes(needle),
  );
}

export function groupLibrary(
  items: readonly LibraryItem[],
): readonly LibraryGroup[] {
  const grouped = Object.groupBy(items, (item) => item.group);
  return Object.entries(grouped)
    .map(([name, groupItems]) => ({ name, items: groupItems ?? [] }))
    .toSorted((first, second) => first.name.localeCompare(second.name));
}

export function usageSummary(
  index: ComponentIndex,
  nodeId: string,
): UsageSummary {
  const usages = instancesOf(index, componentIdsOf(index, nodeId));
  return {
    instances: usages.length,
    pages: new Set(usages.map((usage) => usage.pageId)).size,
  };
}

export function instanceLink(
  index: ComponentIndex,
  instance: StoredNode,
): InstanceLink {
  const ref = instance.props.instance;
  const entry = ref === null ? null : findComponent(index, ref.componentId);
  if (entry === null) return { kind: "broken", tombstone: null };
  if (entry.status === "deleted") return { kind: "broken", tombstone: entry };
  const set =
    entry.setId === null ? null : findComponentSet(index, entry.setId);
  return { kind: "linked", entry, set };
}

export function isActiveComponent(node: StoredNode): boolean {
  const role = node.props.component;
  return role !== null && role.status === "active";
}
