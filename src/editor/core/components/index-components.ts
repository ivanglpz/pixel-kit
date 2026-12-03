import {
  getNode,
  isPagePending,
  type DocumentState,
  type PageState,
  type StoredNode,
} from "../document";
import type { VariableIndex } from "../variables/types";
import { createComponentCaches, type ComponentCaches } from "./caches";
import type { ComponentStatus, VariantProperty, VariantValue } from "./types";

export interface ComponentEntry {
  readonly id: string;
  readonly pageId: string;
  readonly setId: string | null;
  readonly name: string;
  readonly status: ComponentStatus;
  readonly variant: readonly VariantValue[];
}

export interface ComponentSetEntry {
  readonly id: string;
  readonly pageId: string;
  readonly name: string;
  readonly status: ComponentStatus;
  readonly properties: readonly VariantProperty[];
  readonly variantIds: readonly string[];
}

export interface InstanceUsage {
  readonly instanceId: string;
  readonly pageId: string;
  readonly componentId: string;
}

export interface ComponentIndex {
  readonly pages: Readonly<Record<string, PageState>>;
  readonly components: Readonly<Record<string, ComponentEntry>>;
  readonly sets: Readonly<Record<string, ComponentSetEntry>>;
  readonly usages: readonly InstanceUsage[];
  readonly pendingPageIds: readonly string[];
  readonly variables: VariableIndex;
  readonly caches: ComponentCaches;
}

export interface PageEntries {
  readonly components: readonly ComponentEntry[];
  readonly sets: readonly ComponentSetEntry[];
  readonly usages: readonly InstanceUsage[];
}

const EMPTY_ENTRIES: PageEntries = { components: [], sets: [], usages: [] };

function setOf(page: PageState, node: StoredNode): StoredNode | null {
  if (node.parentId === null) return null;
  const parent = getNode(page, node.parentId);
  return parent !== null && parent.props.component?.kind === "set"
    ? parent
    : null;
}

function componentEntry(
  page: PageState,
  node: StoredNode,
): ComponentEntry | null {
  const role = node.props.component;
  if (role === null || role.kind !== "component") return null;
  const set = setOf(page, node);
  const setStatus = set?.props.component?.status ?? "active";
  return {
    id: node.id,
    pageId: page.id,
    setId: set === null ? null : set.id,
    name: node.props.label,
    status: setStatus === "deleted" ? "deleted" : role.status,
    variant: role.variant,
  };
}

function setEntry(page: PageState, node: StoredNode): ComponentSetEntry | null {
  const role = node.props.component;
  if (role === null || role.kind !== "set") return null;
  return {
    id: node.id,
    pageId: page.id,
    name: node.props.label,
    status: role.status,
    properties: role.properties,
    variantIds: node.children.filter(
      (childId) =>
        getNode(page, childId)?.props.component?.kind === "component",
    ),
  };
}

function usageOf(page: PageState, node: StoredNode): InstanceUsage | null {
  if (node.kind !== "INSTANCE" || node.props.instance === null) return null;
  return {
    instanceId: node.id,
    pageId: page.id,
    componentId: node.props.instance.componentId,
  };
}

function collectPage(caches: ComponentCaches, page: PageState): PageEntries {
  if (isPagePending(page)) return EMPTY_ENTRIES;
  const cached = caches.pageEntries.get(page);
  if (cached !== undefined) return cached;
  const nodes = Object.values(page.nodes);
  const entries: PageEntries = {
    components: nodes.flatMap((node) => {
      const entry = componentEntry(page, node);
      return entry === null ? [] : [entry];
    }),
    sets: nodes.flatMap((node) => {
      const entry = setEntry(page, node);
      return entry === null ? [] : [entry];
    }),
    usages: nodes.flatMap((node) => {
      const usage = usageOf(page, node);
      return usage === null ? [] : [usage];
    }),
  };
  caches.pageEntries.set(page, entries);
  return entries;
}

export function createComponentIndex(
  pages: readonly PageState[],
  variables: VariableIndex,
  caches: ComponentCaches,
): ComponentIndex {
  const collected = pages.map((page) => collectPage(caches, page));
  return {
    pages: Object.fromEntries(pages.map((page) => [page.id, page])),
    components: Object.fromEntries(
      collected.flatMap((entries) =>
        entries.components.map((entry) => [entry.id, entry]),
      ),
    ),
    sets: Object.fromEntries(
      collected.flatMap((entries) =>
        entries.sets.map((entry) => [entry.id, entry]),
      ),
    ),
    usages: collected.flatMap((entries) => entries.usages),
    pendingPageIds: pages.filter(isPagePending).map((page) => page.id),
    variables,
    caches,
  };
}

export function buildComponentIndex(
  doc: DocumentState,
  caches: ComponentCaches,
): ComponentIndex {
  const cached = caches.indexes.get(doc.pages);
  if (cached !== undefined && cached.variables === doc.variables) {
    return cached.index;
  }
  const index = createComponentIndex(doc.pages, doc.variables, caches);
  caches.indexes.set(doc.pages, { variables: doc.variables, index });
  return index;
}

export function freshComponentIndex(doc: DocumentState): ComponentIndex {
  return buildComponentIndex(doc, createComponentCaches());
}

export function findComponent(
  index: ComponentIndex,
  componentId: string,
): ComponentEntry | null {
  return Object.hasOwn(index.components, componentId)
    ? (index.components[componentId] ?? null)
    : null;
}

export function findComponentSet(
  index: ComponentIndex,
  setId: string,
): ComponentSetEntry | null {
  return Object.hasOwn(index.sets, setId) ? (index.sets[setId] ?? null) : null;
}

export function componentNode(
  index: ComponentIndex,
  entry: ComponentEntry,
): StoredNode | null {
  const page = Object.hasOwn(index.pages, entry.pageId)
    ? index.pages[entry.pageId]
    : undefined;
  return page === undefined ? null : getNode(page, entry.id);
}

export function findVariant(
  index: ComponentIndex,
  setId: string,
  variant: readonly VariantValue[],
): ComponentEntry | null {
  const set = findComponentSet(index, setId);
  if (set === null) return null;
  const variants = set.variantIds.flatMap((id) => {
    const entry = findComponent(index, id);
    return entry === null ? [] : [entry];
  });
  const matches = (entry: ComponentEntry) =>
    variant.every((wanted) =>
      entry.variant.some(
        (value) =>
          value.property === wanted.property && value.value === wanted.value,
      ),
    );
  const defaults = set.properties.map(
    (property): VariantValue => ({
      property: property.name,
      value: property.defaultValue,
    }),
  );
  const fallback = variants.find((entry) =>
    defaults.every((wanted) =>
      entry.variant.some(
        (value) =>
          value.property === wanted.property && value.value === wanted.value,
      ),
    ),
  );
  return variants.find(matches) ?? fallback ?? variants[0] ?? null;
}

export function instancesOf(
  index: ComponentIndex,
  componentIds: readonly string[],
): readonly InstanceUsage[] {
  return index.usages.filter((usage) =>
    componentIds.includes(usage.componentId),
  );
}

export function componentIdsOf(
  index: ComponentIndex,
  nodeId: string,
): readonly string[] {
  const set = findComponentSet(index, nodeId);
  return set === null ? [nodeId] : [nodeId, ...set.variantIds];
}
