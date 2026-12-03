import { markUnsaved, type DocumentState } from "../core/document";
import type { InvalidReason } from "../core/schema";
import { loadProject, type SerializedProject } from "../core/serializer";
import { createEditorCore, type EditorCore } from "../core/session";

export const MAX_LIVE_SESSIONS = 5;

export type Listener = () => void;

export interface SessionsSnapshot {
  readonly activeId: string | null;
  readonly liveIds: readonly string[];
}

export type OpenResult =
  | { readonly kind: "created"; readonly core: EditorCore }
  | { readonly kind: "reused"; readonly core: EditorCore }
  | { readonly kind: "restore-failed"; readonly reason: InvalidReason };

export interface SessionRegistry {
  readonly open: (projectId: string, initial: DocumentState) => OpenResult;
  readonly close: (projectId: string) => void;
  readonly replace: (
    projectId: string,
    doc: DocumentState,
  ) => EditorCore | null;
  readonly get: (projectId: string) => EditorCore | null;
  readonly clear: () => void;
  readonly getSnapshot: () => SessionsSnapshot;
  readonly subscribe: (listener: Listener) => () => void;
}

interface LiveSession {
  readonly projectId: string;
  readonly core: EditorCore;
}

interface SuspendedSession {
  readonly json: SerializedProject;
  readonly hasUnsavedChanges: boolean;
}

type Restoration =
  | { readonly kind: "restored"; readonly doc: DocumentState }
  | { readonly kind: "failed"; readonly reason: InvalidReason };

interface RegistryCell {
  readonly live: readonly LiveSession[];
  readonly suspended: Readonly<Record<string, SuspendedSession>>;
  readonly snapshot: SessionsSnapshot;
  readonly listeners: readonly Listener[];
}

interface OpenOutcome {
  readonly state: RegistryCell | null;
  readonly result: OpenResult;
}

interface ReplaceOutcome {
  readonly state: RegistryCell;
  readonly core: EditorCore;
}

function toSnapshot(
  live: readonly LiveSession[],
  activeId: string | null,
): SessionsSnapshot {
  return { activeId, liveIds: live.map((session) => session.projectId) };
}

function restoreDocument(
  suspended: SuspendedSession | null,
  initial: DocumentState,
): Restoration {
  if (suspended === null) return { kind: "restored", doc: initial };
  const loaded = loadProject(suspended.json);
  if (loaded.kind === "invalid") {
    return { kind: "failed", reason: loaded.reason };
  }
  return {
    kind: "restored",
    doc: suspended.hasUnsavedChanges ? markUnsaved(loaded.doc) : loaded.doc,
  };
}

function withoutKey<Value>(
  record: Readonly<Record<string, Value>>,
  key: string,
): Readonly<Record<string, Value>> {
  return Object.fromEntries(
    Object.entries(record).filter(([recordKey]) => recordKey !== key),
  );
}

function findLive(
  live: readonly LiveSession[],
  projectId: string,
): LiveSession | null {
  return live.find((session) => session.projectId === projectId) ?? null;
}

function publishedState(
  state: RegistryCell,
  live: readonly LiveSession[],
  activeId: string | null,
): RegistryCell {
  return { ...state, live, snapshot: toSnapshot(live, activeId) };
}

function restoreFor(
  state: RegistryCell,
  projectId: string,
  existing: LiveSession | null,
  initial: DocumentState,
): Restoration {
  if (existing !== null) return { kind: "restored", doc: initial };
  const suspended = Object.hasOwn(state.suspended, projectId)
    ? (state.suspended[projectId] ?? null)
    : null;
  return restoreDocument(suspended, initial);
}

function suspendEvicted(
  suspended: Readonly<Record<string, SuspendedSession>>,
  projectId: string,
  evicted: readonly LiveSession[],
): Readonly<Record<string, SuspendedSession>> {
  return {
    ...withoutKey(suspended, projectId),
    ...Object.fromEntries(
      evicted.map((candidate) => [
        candidate.projectId,
        {
          json: candidate.core.serialize(),
          hasUnsavedChanges: candidate.core.hasUnsavedChanges(),
        },
      ]),
    ),
  };
}

function openedState(
  state: RegistryCell,
  projectId: string,
  initial: DocumentState,
  limit: number,
): OpenOutcome {
  const existing = findLive(state.live, projectId);
  const restoration = restoreFor(state, projectId, existing, initial);
  if (restoration.kind === "failed") {
    return {
      state: null,
      result: { kind: "restore-failed", reason: restoration.reason },
    };
  }

  const session: LiveSession = existing ?? {
    projectId,
    core: createEditorCore(restoration.doc),
  };
  const others = state.live.filter(
    (candidate) => candidate.projectId !== projectId,
  );
  const overflow = Math.max(others.length + 1 - limit, 0);
  const evicted = others.slice(0, overflow);
  const suspended = suspendEvicted(state.suspended, projectId, evicted);

  return {
    state: publishedState(
      { ...state, suspended },
      [...others.slice(overflow), session],
      projectId,
    ),
    result: {
      kind: existing === null ? "created" : "reused",
      core: session.core,
    },
  };
}

function closedState(state: RegistryCell, projectId: string): RegistryCell {
  const remaining = state.live.filter(
    (session) => session.projectId !== projectId,
  );
  const activeId =
    state.snapshot.activeId === projectId
      ? (remaining.at(-1)?.projectId ?? null)
      : state.snapshot.activeId;
  return publishedState(
    { ...state, suspended: withoutKey(state.suspended, projectId) },
    remaining,
    activeId,
  );
}

function replacedState(
  state: RegistryCell,
  projectId: string,
  doc: DocumentState,
): ReplaceOutcome | null {
  if (findLive(state.live, projectId) === null) return null;
  const core = createEditorCore(doc);
  const live = state.live.map((session) =>
    session.projectId === projectId ? { projectId, core } : session,
  );
  return {
    state: publishedState(state, live, state.snapshot.activeId),
    core,
  };
}

function clearedState(state: RegistryCell): RegistryCell {
  return publishedState({ ...state, suspended: {} }, [], null);
}

const EMPTY_CELL: RegistryCell = {
  live: [],
  suspended: {},
  snapshot: { activeId: null, liveIds: [] },
  listeners: [],
};

function listenerAdded(state: RegistryCell, listener: Listener): RegistryCell {
  return { ...state, listeners: [...state.listeners, listener] };
}

function listenerRemoved(
  state: RegistryCell,
  listener: Listener,
): RegistryCell {
  return {
    ...state,
    listeners: state.listeners.filter((candidate) => candidate !== listener),
  };
}

export function createSessionRegistry(limit: number): SessionRegistry {
  const cell: { current: RegistryCell } = { current: EMPTY_CELL };

  const publish = (next: RegistryCell) => {
    cell.current = next;
    next.listeners.forEach((listener) => listener());
  };

  const open = (projectId: string, initial: DocumentState): OpenResult => {
    const outcome = openedState(cell.current, projectId, initial, limit);
    if (outcome.state !== null) publish(outcome.state);
    return outcome.result;
  };

  const close = (projectId: string) =>
    publish(closedState(cell.current, projectId));

  const replace = (projectId: string, doc: DocumentState) => {
    const outcome = replacedState(cell.current, projectId, doc);
    if (outcome === null) return null;
    publish(outcome.state);
    return outcome.core;
  };

  const clear = () => publish(clearedState(cell.current));

  const get = (projectId: string): EditorCore | null =>
    findLive(cell.current.live, projectId)?.core ?? null;

  const getSnapshot = () => cell.current.snapshot;

  const subscribe = (listener: Listener) => {
    cell.current = listenerAdded(cell.current, listener);
    return () => {
      cell.current = listenerRemoved(cell.current, listener);
    };
  };

  return { open, close, replace, get, clear, getSnapshot, subscribe };
}
