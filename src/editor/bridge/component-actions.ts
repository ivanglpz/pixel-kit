import { v4 as createId } from "uuid";
import { resolveForDetach } from "../core/commands/components";
import { parseNodeAddress } from "../core/components/address";
import { overridesAt } from "../core/components/overrides";
import {
  buildComponentIndex,
  componentNode,
  findComponent,
  findComponentSet,
  instancesOf,
  componentIdsOf,
} from "../core/components/index-components";
import type { OverrideKey, VariantValue } from "../core/components/types";
import { getCurrentPage, getNode, getPage } from "../core/document";
import type { EditorCore } from "../core/session";
import { collectSubtreeIds } from "../core/tree";
import type { Point } from "../core/types";
import { getCanvasViewCenter } from "./canvas-view";
import { DEFAULT_PAGE_COLOR } from "./pure-core";

const ORIGIN: Point = { x: 0, y: 0 };

export interface VariantLabels {
  readonly property: string;
  readonly first: string;
  readonly next: (position: number) => string;
}

function currentPageId(core: EditorCore): string | null {
  return core.getSnapshot().doc.currentPageId;
}

export function createComponent(
  core: EditorCore,
  nodeId: string,
  pageName: string,
): boolean {
  const pageId = currentPageId(core);
  if (pageId === null) return false;
  const page = getCurrentPage(core.getSnapshot().doc);
  const node = page === null ? null : getNode(page, nodeId);
  if (node === null || node.kind !== "FRAME" || node.props.component !== null) {
    return false;
  }
  const hasPage = core
    .getSnapshot()
    .doc.pages.some((candidate) => candidate.role === "components");
  if (!hasPage) {
    core.dispatch({
      kind: "ensureComponentsPage",
      pageId: createId(),
      name: pageName,
      color: DEFAULT_PAGE_COLOR,
    });
  }
  return core.dispatch({ kind: "makeComponent", pageId, nodeId }).kind === "ok";
}

export function createSelectedComponent(
  core: EditorCore,
  pageName: string,
): boolean {
  const [nodeId] = core.getSnapshot().selectedIds;
  return nodeId === undefined ? false : createComponent(core, nodeId, pageName);
}

function resolveVariantSourceId(
  index: ReturnType<typeof buildComponentIndex>,
  componentId: string,
): string {
  const ownerSet = findComponentSet(index, componentId);
  return ownerSet === null
    ? componentId
    : (ownerSet.variantIds[0] ?? componentId);
}

function countVariantValues(
  index: ReturnType<typeof buildComponentIndex>,
  setId: string | null,
): number {
  const set = setId === null ? null : findComponentSet(index, setId);
  return set === null ? 1 : (set.properties[0]?.values.length ?? 1);
}

export function addComponentVariant(
  core: EditorCore,
  componentId: string,
  labels: VariantLabels,
): boolean {
  const { doc, caches } = core.getSnapshot();
  const index = buildComponentIndex(doc, caches);
  const sourceId = resolveVariantSourceId(index, componentId);
  const entry = findComponent(index, sourceId);
  if (entry === null) return false;
  const page = getPage(doc, entry.pageId);
  if (page === null) return false;
  const valueCount = countVariantValues(index, entry.setId);
  const idMap = Object.fromEntries(
    collectSubtreeIds(page, sourceId).map((id) => [id, createId()]),
  );
  const result = core.dispatch({
    kind: "addVariant",
    pageId: entry.pageId,
    componentId: sourceId,
    setId: createId(),
    idMap,
    propertyName: labels.property,
    firstValue: labels.first,
    newValue: labels.next(valueCount + 1),
  });
  if (result.kind !== "ok") return false;
  const copyId = idMap[sourceId];
  if (copyId === undefined) return false;
  core.select([copyId]);
  return true;
}

export function insertComponentAt(
  core: EditorCore,
  componentId: string,
  at: Point,
): boolean {
  const { doc, caches } = core.getSnapshot();
  const pageId = doc.currentPageId;
  if (pageId === null) return false;
  const index = buildComponentIndex(doc, caches);
  const entry = findComponent(index, componentId);
  const source = entry === null ? null : componentNode(index, entry);
  if (source === null) return false;
  const nodeId = createId();
  const result = core.dispatch({
    kind: "insertInstance",
    pageId,
    parentId: null,
    index: null,
    nodeId,
    componentId,
    x: at.x - source.props.width / 2,
    y: at.y - source.props.height / 2,
  });
  if (result.kind !== "ok") return false;
  core.select([nodeId]);
  return true;
}

export function insertComponentAtViewCenter(
  core: EditorCore,
  componentId: string,
): boolean {
  return insertComponentAt(
    core,
    componentId,
    getCanvasViewCenter(core) ?? ORIGIN,
  );
}

export function detachInstance(core: EditorCore, instanceId: string): boolean {
  const { doc } = core.getSnapshot();
  const pageId = doc.currentPageId;
  if (pageId === null) return false;
  const idMap = Object.fromEntries(
    resolveForDetach(doc, pageId, instanceId).map((id) => [id, createId()]),
  );
  const result = core.dispatch({
    kind: "detachInstance",
    pageId,
    instanceId,
    idMap,
  });
  if (result.kind !== "ok") return false;
  core.select([instanceId]);
  return true;
}

export function detachSelectedInstance(core: EditorCore): boolean {
  const { doc, selectedIds } = core.getSnapshot();
  const page = getCurrentPage(doc);
  const [nodeId] = selectedIds;
  if (page === null || nodeId === undefined) return false;
  const node = getNode(page, nodeId);
  return node !== null && node.kind === "INSTANCE"
    ? detachInstance(core, nodeId)
    : false;
}

export function resetInstanceOverrides(
  core: EditorCore,
  instanceId: string,
  keys: readonly OverrideKey[] | null,
): boolean {
  const pageId = currentPageId(core);
  if (pageId === null) return false;
  return (
    core.dispatch({ kind: "resetOverrides", pageId, instanceId, keys }).kind ===
    "ok"
  );
}

export function swapInstance(
  core: EditorCore,
  instanceId: string,
  componentId: string,
): boolean {
  const pageId = currentPageId(core);
  if (pageId === null) return false;
  return (
    core.dispatch({ kind: "swapInstance", pageId, instanceId, componentId })
      .kind === "ok"
  );
}

export function setInstanceVariant(
  core: EditorCore,
  instanceId: string,
  value: VariantValue,
): boolean {
  const pageId = currentPageId(core);
  if (pageId === null) return false;
  return (
    core.dispatch({ kind: "setInstanceVariant", pageId, instanceId, value })
      .kind === "ok"
  );
}

export function restoreComponent(
  core: EditorCore,
  componentId: string,
): boolean {
  const { doc, caches } = core.getSnapshot();
  const index = buildComponentIndex(doc, caches);
  const entry = findComponent(index, componentId);
  if (entry === null) return false;
  return (
    core.dispatch({
      kind: "restoreComponent",
      pageId: entry.pageId,
      componentId,
    }).kind === "ok"
  );
}

export function goToComponent(core: EditorCore, componentId: string): boolean {
  const { doc, caches } = core.getSnapshot();
  const index = buildComponentIndex(doc, caches);
  const entry =
    findComponent(index, componentId) ?? findComponentSet(index, componentId);
  if (entry === null) return false;
  if (doc.currentPageId !== entry.pageId) {
    core.dispatch({ kind: "setPage", pageId: entry.pageId });
  }
  core.select([componentId]);
  return true;
}

export function selectInstancesOf(core: EditorCore, nodeId: string): boolean {
  const { doc, caches } = core.getSnapshot();
  const index = buildComponentIndex(doc, caches);
  const usages = instancesOf(index, componentIdsOf(index, nodeId));
  const onPage = usages.filter((usage) => usage.pageId === doc.currentPageId);
  const target = onPage.length > 0 ? onPage : usages;
  const [first] = target;
  if (first === undefined) return false;
  if (doc.currentPageId !== first.pageId) {
    core.dispatch({ kind: "setPage", pageId: first.pageId });
  }
  core.select(
    target
      .filter((usage) => usage.pageId === first.pageId)
      .map((usage) => usage.instanceId),
  );
  return true;
}

export function resetLayerOverrides(core: EditorCore, nodeId: string): boolean {
  const address = parseNodeAddress(nodeId);
  if (address.kind !== "instance-child") return false;
  const page = getCurrentPage(core.getSnapshot().doc);
  const instance = page === null ? null : getNode(page, address.instanceId);
  const ref = instance === null ? null : instance.props.instance;
  if (ref === null) return false;
  return resetInstanceOverrides(
    core,
    address.instanceId,
    overridesAt(ref.overrides, address.path).map((override) => ({
      path: override.path,
      prop: override.prop,
    })),
  );
}
