import type { Command, RejectReason } from "./commands/types";
import { parseNodeAddress } from "./components/address";
import {
  createComponentCaches,
  type ComponentCaches,
} from "./components/caches";
import { syncInstances } from "./components/sync-instances";
import { instanceIdsOn } from "./components/view-page";
import {
  getCurrentPage,
  getNode,
  getPage,
  hasUnsavedChanges,
  isPagePending,
  hydratePage as hydrateDocumentPage,
  markSaved as markSavedDocument,
  setPageViewport,
  type DocumentState,
  type PageHydration,
  type PageState,
} from "./document";
import {
  applyPatch,
  canRedo,
  canUndo,
  composePatches,
  createHistory,
  diffPatch,
  recordPatch,
  redo,
  undo,
  type HistoryState,
  type HistoryStep,
  type Patch,
} from "./history";
import { DEFAULT_NODE_PROPS } from "./factory";
import { IDLE_INTERACTION, type Interaction } from "./interaction/types";
import { reduceCommand } from "./reducer";
import { serializeProject, type SerializedProject } from "./serializer";
import {
  createStore,
  nodeTopic,
  type Listener,
  type Store,
  type Topic,
} from "./store";
import type { DrawConfig, Tool, Viewport } from "./types";
import { syncDocumentVariables } from "./variables/sync-document";
import type { VariableIndex } from "./variables/types";

export interface EditorSnapshot {
  readonly doc: DocumentState;
  readonly history: HistoryState;
  readonly selectedIds: readonly string[];
  readonly tool: Tool;
  readonly drawConfig: DrawConfig;
  readonly interaction: Interaction;
  readonly caches: ComponentCaches;
  readonly agentMarks: readonly string[];
}

export const INITIAL_DRAW_CONFIG: DrawConfig = {
  strokeColor: "#28a0f0",
  strokeWidth: 2,
  lineCap: DEFAULT_NODE_PROPS.lineCap,
  lineJoin: DEFAULT_NODE_PROPS.lineJoin,
  dash: DEFAULT_NODE_PROPS.dash,
  shadowColor: DEFAULT_NODE_PROPS.shadowColor,
  shadowBlur: DEFAULT_NODE_PROPS.shadowBlur,
  shadowOffsetX: DEFAULT_NODE_PROPS.shadowOffsetX,
  shadowOffsetY: DEFAULT_NODE_PROPS.shadowOffsetY,
  shadowOpacity: DEFAULT_NODE_PROPS.shadowOpacity,
};

export const HISTORYLESS_COMMANDS: readonly Command["kind"][] = [
  "syncVariables",
  "setPageVariableMode",
  "syncInstances",
];

export type DispatchResult =
  | { readonly kind: "ok"; readonly changed: readonly string[] }
  | {
      readonly kind: "rejected";
      readonly reason: RejectReason | "empty-history";
    };

export interface EditorCore {
  readonly getSnapshot: () => EditorSnapshot;
  readonly dispatch: (command: Command) => DispatchResult;
  readonly transaction: (commands: readonly Command[]) => DispatchResult;
  readonly select: (nodeIds: readonly string[]) => void;
  readonly setTool: (tool: Tool) => void;
  readonly setDrawConfig: (config: Partial<DrawConfig>) => void;
  readonly setInteraction: (interaction: Interaction) => void;
  readonly setViewport: (viewport: Viewport) => void;
  readonly setVariables: (index: VariableIndex) => void;
  readonly markAgentChanges: (nodeIds: readonly string[]) => void;
  readonly applyPatch: (patch: Patch) => DispatchResult;
  readonly hydratePage: (pageId: string, hydration: PageHydration) => void;
  readonly undo: () => DispatchResult;
  readonly redo: () => DispatchResult;
  readonly canUndo: () => boolean;
  readonly canRedo: () => boolean;
  readonly hasUnsavedChanges: () => boolean;
  readonly markSaved: () => void;
  readonly subscribe: (topic: Topic, listener: Listener) => () => void;
  readonly serialize: () => SerializedProject;
}

interface TransactionStep {
  readonly doc: DocumentState;
  readonly changed: readonly string[];
  readonly patch: Patch | null;
}

type TransactionOutcome =
  | { readonly kind: "ok"; readonly step: TransactionStep }
  | { readonly kind: "rejected"; readonly reason: RejectReason };

type HistoryMove = (
  history: HistoryState,
  doc: DocumentState,
  pageId: string,
) => HistoryStep | null;

type HistoryCheck = (history: HistoryState, pageId: string) => boolean;

function mergePatches(first: Patch | null, second: Patch | null): Patch | null {
  if (first === null) return second;
  if (second === null) return first;
  return composePatches(first, second);
}

function addIds(
  current: readonly string[],
  incoming: readonly string[],
): readonly string[] {
  return [...current, ...incoming.filter((id) => !current.includes(id))];
}

function runCommand(
  step: TransactionStep,
  command: Command,
): TransactionOutcome {
  const result = reduceCommand(step.doc, command);
  if (result.kind === "rejected") return result;
  return {
    kind: "ok",
    step: {
      doc: result.doc,
      changed: addIds(step.changed, result.changed),
      patch: HISTORYLESS_COMMANDS.includes(command.kind)
        ? step.patch
        : mergePatches(
            step.patch,
            diffPatch(step.doc, result.doc, command.pageId, result.changed),
          ),
    },
  };
}

function runTransaction(
  doc: DocumentState,
  commands: readonly Command[],
): TransactionOutcome {
  const initial: TransactionOutcome = {
    kind: "ok",
    step: { doc, changed: [], patch: null },
  };
  return commands.reduce<TransactionOutcome>(
    (outcome, command) =>
      outcome.kind === "rejected" ? outcome : runCommand(outcome.step, command),
    initial,
  );
}

function isSelectable(page: PageState, id: string): boolean {
  const address = parseNodeAddress(id);
  if (address.kind === "stored") return getNode(page, id) !== null;
  const instance = getNode(page, address.instanceId);
  return instance !== null && instance.kind === "INSTANCE";
}

function keepExisting(
  page: PageState | null,
  nodeIds: readonly string[],
): readonly string[] {
  if (page === null) return [];
  return nodeIds.filter(
    (id, index) => nodeIds.indexOf(id) === index && isSelectable(page, id),
  );
}

interface SyncedDocument {
  readonly doc: DocumentState;
  readonly changed: readonly string[];
}

function withInstances(
  doc: DocumentState,
  changed: readonly string[],
  caches: ComponentCaches,
): SyncedDocument {
  const synced = syncInstances(doc, caches);
  return {
    doc: synced.doc,
    changed: addIds(changed, synced.changed),
  };
}

function hasSameIds(
  left: readonly string[],
  right: readonly string[],
): boolean {
  return (
    left.length === right.length &&
    left.every((id, index) => id === right[index])
  );
}

type EditorStore = Store<EditorSnapshot>;

function commit(
  store: EditorStore,
  next: EditorSnapshot,
  changed: readonly string[],
  extraTopics: readonly Topic[],
) {
  const selectedIds = keepExisting(getCurrentPage(next.doc), next.selectedIds);
  const hasSelectionChanged = !hasSameIds(
    store.getState().selectedIds,
    selectedIds,
  );
  const selectionTopics: readonly Topic[] = hasSelectionChanged
    ? ["selection"]
    : [];
  store.setState({ ...next, selectedIds }, [
    "doc",
    ...changed.map(nodeTopic),
    ...instanceIdsOn(next.caches, getCurrentPage(next.doc)).map(nodeTopic),
    ...extraTopics,
    ...selectionTopics,
  ]);
}

function isCrossPage(commands: readonly Command[]): boolean {
  const [first] = commands;
  return (
    first !== undefined &&
    commands.some((command) => command.pageId !== first.pageId)
  );
}

function transaction(
  store: EditorStore,
  commands: readonly Command[],
): DispatchResult {
  const current = store.getState();
  if (isCrossPage(commands)) {
    return { kind: "rejected", reason: "cross-page-transaction" };
  }
  const outcome = runTransaction(current.doc, commands);
  if (outcome.kind === "rejected") return outcome;

  const { step } = outcome;
  if (step.doc === current.doc) return { kind: "ok", changed: step.changed };
  const synced = withInstances(step.doc, step.changed, current.caches);
  commit(
    store,
    {
      ...current,
      doc: synced.doc,
      history:
        step.patch === null
          ? current.history
          : recordPatch(current.history, step.patch),
    },
    synced.changed,
    ["history"],
  );
  return { kind: "ok", changed: synced.changed };
}

function syncHistoryStep(step: HistoryStep, pageId: string): SyncedDocument {
  const synced = reduceCommand(step.doc, {
    kind: "syncVariables",
    pageId,
    nodeIds: step.changed,
  });
  if (synced.kind !== "ok") return { doc: step.doc, changed: step.changed };
  return { doc: synced.doc, changed: addIds(step.changed, synced.changed) };
}

function commitHistoryStep(
  store: EditorStore,
  step: HistoryStep,
  pageId: string,
): DispatchResult {
  const variables = syncHistoryStep(step, pageId);
  const { doc: instancesDoc, changed } = withInstances(
    variables.doc,
    variables.changed,
    store.getState().caches,
  );
  commit(
    store,
    { ...store.getState(), doc: instancesDoc, history: step.history },
    changed,
    ["history"],
  );
  return { kind: "ok", changed };
}

function moveInHistory(store: EditorStore, move: HistoryMove): DispatchResult {
  const { doc, history } = store.getState();
  if (doc.currentPageId === null) {
    return { kind: "rejected", reason: "unknown-page" };
  }
  const step = move(history, doc, doc.currentPageId);
  if (step === null) return { kind: "rejected", reason: "empty-history" };
  return commitHistoryStep(store, step, doc.currentPageId);
}

function applyHistoryPatch(store: EditorStore, patch: Patch): DispatchResult {
  const { doc, history } = store.getState();
  const page = getPage(doc, patch.pageId);
  if (page === null || isPagePending(page)) {
    return { kind: "rejected", reason: "unknown-page" };
  }
  return commitHistoryStep(
    store,
    {
      history: recordPatch(history, patch),
      doc: applyPatch(doc, patch),
      changed: patch.nodes.map((change) => change.id),
    },
    patch.pageId,
  );
}

function markAgentChanges(store: EditorStore, nodeIds: readonly string[]) {
  const current = store.getState();
  if (hasSameIds(current.agentMarks, nodeIds)) return;
  store.setState({ ...current, agentMarks: nodeIds }, ["marks"]);
}

function hasHistory(store: EditorStore, check: HistoryCheck): boolean {
  const { doc, history } = store.getState();
  return doc.currentPageId !== null && check(history, doc.currentPageId);
}

function select(store: EditorStore, nodeIds: readonly string[]) {
  const current = store.getState();
  const selectedIds = keepExisting(getCurrentPage(current.doc), nodeIds);
  if (hasSameIds(current.selectedIds, selectedIds)) return;
  store.setState({ ...current, selectedIds }, ["selection"]);
}

function setTool(store: EditorStore, tool: Tool) {
  const current = store.getState();
  if (current.tool === tool) return;
  store.setState({ ...current, tool }, ["tool"]);
}

function setDrawConfig(store: EditorStore, config: Partial<DrawConfig>) {
  const current = store.getState();
  store.setState(
    { ...current, drawConfig: { ...current.drawConfig, ...config } },
    ["tool"],
  );
}

function setInteraction(store: EditorStore, interaction: Interaction) {
  const current = store.getState();
  if (current.interaction === interaction) return;
  store.setState({ ...current, interaction }, ["interaction"]);
}

function setViewport(store: EditorStore, viewport: Viewport) {
  const current = store.getState();
  const { currentPageId } = current.doc;
  if (currentPageId === null) return;
  store.setState(
    {
      ...current,
      doc: setPageViewport(current.doc, currentPageId, viewport),
    },
    ["viewport"],
  );
}

function setVariables(store: EditorStore, index: VariableIndex) {
  const current = store.getState();
  if (current.doc.variables === index) return;
  const synced = syncDocumentVariables({ ...current.doc, variables: index });
  const resized = withInstances(synced.doc, synced.changed, current.caches);
  commit(store, { ...current, doc: resized.doc }, resized.changed, []);
}

function hydratePage(
  store: EditorStore,
  pageId: string,
  hydration: PageHydration,
) {
  const current = store.getState();
  const hydrated = hydrateDocumentPage(current.doc, pageId, hydration);
  if (hydrated === current.doc) return;
  const { doc, changed } = withInstances(hydrated, [], current.caches);
  store.setState({ ...current, doc }, ["doc", ...changed.map(nodeTopic)]);
}

function markSaved(store: EditorStore) {
  const current = store.getState();
  const doc = markSavedDocument(current.doc);
  if (doc === current.doc) return;
  store.setState({ ...current, doc }, ["doc"]);
}

function createInitialSnapshot(initial: DocumentState): EditorSnapshot {
  return {
    doc: initial,
    history: createHistory(),
    selectedIds: [],
    tool: "MOVE",
    drawConfig: INITIAL_DRAW_CONFIG,
    interaction: IDLE_INTERACTION,
    caches: createComponentCaches(),
    agentMarks: [],
  };
}

export function createEditorCore(initial: DocumentState): EditorCore {
  const store = createStore<EditorSnapshot>(createInitialSnapshot(initial));
  const run = (commands: readonly Command[]) => transaction(store, commands);

  return {
    getSnapshot: store.getState,
    dispatch: (command) => run([command]),
    transaction: run,
    select: (nodeIds) => select(store, nodeIds),
    setTool: (tool) => setTool(store, tool),
    setDrawConfig: (config) => setDrawConfig(store, config),
    setInteraction: (interaction) => setInteraction(store, interaction),
    setViewport: (viewport) => setViewport(store, viewport),
    setVariables: (index) => setVariables(store, index),
    markAgentChanges: (nodeIds) => markAgentChanges(store, nodeIds),
    applyPatch: (patch) => applyHistoryPatch(store, patch),
    hydratePage: (pageId, hydration) => hydratePage(store, pageId, hydration),
    undo: () => moveInHistory(store, undo),
    redo: () => moveInHistory(store, redo),
    canUndo: () => hasHistory(store, canUndo),
    canRedo: () => hasHistory(store, canRedo),
    hasUnsavedChanges: () => hasUnsavedChanges(store.getState().doc),
    markSaved: () => markSaved(store),
    subscribe: store.subscribe,
    serialize: () => serializeProject(store.getState().doc),
  };
}
