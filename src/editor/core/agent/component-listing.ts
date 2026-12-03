import {
  freshComponentIndex,
  instancesOf,
  type ComponentEntry,
  type ComponentIndex,
  type ComponentSetEntry,
} from "../components/index-components";
import { OVERRIDABLE_BY_KIND } from "../components/overrides";
import { componentLayers } from "../components/resolve-instance";
import type {
  ComponentStatus,
  VariantProperty,
  VariantValue,
} from "../components/types";
import { getNode, type DocumentState, type StoredNode } from "../document";
import type { NodeKind } from "../types";

export interface ComponentRow {
  readonly id: string;
  readonly name: string;
  readonly pageId: string;
  readonly page: string;
  readonly set: string | null;
  readonly variant: string | null;
  readonly status: ComponentStatus;
  readonly instances: number;
}

export interface ComponentSetRow {
  readonly id: string;
  readonly name: string;
  readonly pageId: string;
  readonly page: string;
  readonly properties: string;
  readonly variants: number;
  readonly status: ComponentStatus;
  readonly instances: number;
}

export interface ComponentSlotRow {
  readonly component: string;
  readonly path: string;
  readonly layer: string;
  readonly kind: NodeKind;
  readonly props: string;
}

export interface ComponentListing {
  readonly componentsPageId: string | null;
  readonly components: readonly ComponentRow[];
  readonly sets: readonly ComponentSetRow[];
  readonly slots: readonly ComponentSlotRow[];
  readonly truncated: boolean;
}

export interface ComponentListingLimits {
  readonly maxRows: number;
  readonly maxSlots: number;
}

export function describeOverridableProps(): string {
  return Object.entries(OVERRIDABLE_BY_KIND)
    .map(([kind, props]) => `${kind} ${props.join(", ")}`)
    .join("; ");
}

export function describeVariant(
  variant: readonly VariantValue[],
): string | null {
  return variant.length === 0
    ? null
    : variant.map((value) => `${value.property}=${value.value}`).join(", ");
}

function describeProperties(properties: readonly VariantProperty[]): string {
  return properties
    .map(
      (property) =>
        `${property.name}: ${property.values.join("|")} (default ${property.defaultValue})`,
    )
    .join("; ");
}

function pageName(index: ComponentIndex, pageId: string): string {
  const page = Object.hasOwn(index.pages, pageId)
    ? index.pages[pageId]
    : undefined;
  return page === undefined ? "" : page.name;
}

function findLayerNode(index: ComponentIndex, id: string): StoredNode | null {
  return Object.values(index.pages).reduce<StoredNode | null>(
    (found, page) => found ?? getNode(page, id),
    null,
  );
}

function matchesQuery(name: string, query: string | null): boolean {
  return query === null || name.toLowerCase().includes(query.toLowerCase());
}

function componentRow(
  index: ComponentIndex,
  entry: ComponentEntry,
): ComponentRow {
  return {
    id: entry.id,
    name: entry.name,
    pageId: entry.pageId,
    page: pageName(index, entry.pageId),
    set: entry.setId,
    variant: describeVariant(entry.variant),
    status: entry.status,
    instances: instancesOf(index, [entry.id]).length,
  };
}

function setRow(
  index: ComponentIndex,
  set: ComponentSetEntry,
): ComponentSetRow {
  return {
    id: set.id,
    name: set.name,
    pageId: set.pageId,
    page: pageName(index, set.pageId),
    properties: describeProperties(set.properties),
    variants: set.variantIds.length,
    status: set.status,
    instances: instancesOf(index, set.variantIds).length,
  };
}

function slotRows(
  index: ComponentIndex,
  entry: ComponentEntry,
): readonly ComponentSlotRow[] {
  return componentLayers(index, entry.id).flatMap((layer) => {
    if (layer.path === "") return [];
    const node = findLayerNode(index, layer.id);
    if (node === null) return [];
    return [
      {
        component: entry.id,
        path: layer.path,
        layer: layer.namePath,
        kind: node.kind,
        props: OVERRIDABLE_BY_KIND[node.kind].join(" "),
      },
    ];
  });
}

function ownerName(index: ComponentIndex, entry: ComponentEntry): string {
  if (entry.setId === null || !Object.hasOwn(index.sets, entry.setId)) {
    return entry.name;
  }
  return index.sets[entry.setId]?.name ?? entry.name;
}

export function toComponentListing(
  doc: DocumentState,
  query: string | null,
  limits: ComponentListingLimits,
): ComponentListing {
  const index = freshComponentIndex(doc);
  const components = Object.values(index.components).filter((entry) =>
    matchesQuery(ownerName(index, entry), query),
  );
  const sets = Object.values(index.sets).filter((set) =>
    matchesQuery(set.name, query),
  );
  const keptComponents = components.slice(0, limits.maxRows);
  const keptSets = sets.slice(0, limits.maxRows);
  const slots = keptComponents.flatMap((entry) => slotRows(index, entry));
  const componentsPage = doc.pages.find((page) => page.role === "components");
  return {
    componentsPageId: componentsPage === undefined ? null : componentsPage.id,
    components: keptComponents.map((entry) => componentRow(index, entry)),
    sets: keptSets.map((set) => setRow(index, set)),
    slots: slots.slice(0, limits.maxSlots),
    truncated:
      keptComponents.length < components.length ||
      keptSets.length < sets.length ||
      slots.length > limits.maxSlots,
  };
}
