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

interface Transition<Result> {
  readonly state: RegistryCell;
  readonly result: Result;
}

function findLive(state: RegistryCell, projectId: string): LiveSession | null {
  return state.live.find((session) => session.projectId === projectId) ?? null;
}

function withLive(
  state: RegistryCell,
  live: readonly LiveSession[],
  activeId: string | null,
): RegistryCell {
  return { ...state, live, snapshot: toSnapshot(live, activeId) };
}

function suspendedFor(
  suspended: RegistryCell["suspended"],
  projectId: string,
): SuspendedSession | null {
  return Object.hasOwn(suspended, projectId)
    ? (suspended[projectId] ?? null)
    : null;
}

function suspend(
  suspended: RegistryCell["suspended"],
  evicted: readonly LiveSession[],
  projectId: string,
): RegistryCell["suspended"] {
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

function newSession(projectId: string, doc: DocumentState): LiveSession {
  return { projectId, core: createEditorCore(doc) };
}

function openIn(
  state: RegistryCell,
  limit: number,
  projectId: string,
  initial: DocumentState,
): Transition<OpenResult> {
  const existing = findLive(state, projectId);
  const restoration: Restoration =
    existing === null
      ? restoreDocument(suspendedFor(state.suspended, projectId), initial)
      : { kind: "restored", doc: initial };
  if (restoration.kind === "failed") {
    return {
      state,
      result: { kind: "restore-failed", reason: restoration.reason },
    };
  }
  const session = existing ?? newSession(projectId, restoration.doc);
  const others = state.live.filter(
    (candidate) => candidate.projectId !== projectId,
  );
  const overflow = Math.max(others.length + 1 - limit, 0);
  const suspended = suspend(
    state.suspended,
    others.slice(0, overflow),
    projectId,
  );
  return {
    state: withLive(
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

function closeIn(state: RegistryCell, projectId: string): RegistryCell {
  const remaining = state.live.filter(
    (session) => session.projectId !== projectId,
  );
  const activeId =
    state.snapshot.activeId === projectId
      ? (remaining.at(-1)?.projectId ?? null)
      : state.snapshot.activeId;
  return withLive(
    { ...state, suspended: withoutKey(state.suspended, projectId) },
    remaining,
    activeId,
  );
}

function replaceIn(
  state: RegistryCell,
  projectId: string,
  doc: DocumentState,
): Transition<EditorCore | null> {
  if (findLive(state, projectId) === null) return { state, result: null };
  const core = createEditorCore(doc);
  return {
    state: withLive(
      state,
      state.live.map((session) =>
        session.projectId === projectId ? { projectId, core } : session,
      ),
      state.snapshot.activeId,
    ),
    result: core,
  };
}

function addListener(state: RegistryCell, listener: Listener): RegistryCell {
  return { ...state, listeners: [...state.listeners, listener] };
}

function removeListener(state: RegistryCell, listener: Listener): RegistryCell {
  return {
    ...state,
    listeners: state.listeners.filter((candidate) => candidate !== listener),
  };
}

function clearIn(state: RegistryCell): RegistryCell {
  return withLive({ ...state, suspended: {} }, [], null);
}

export function createSessionRegistry(limit: number): SessionRegistry {
  const cell: { current: RegistryCell } = {
    current: {
      live: [],
      suspended: {},
      snapshot: { activeId: null, liveIds: [] },
      listeners: [],
    },
  };

  const commit = (next: RegistryCell): void => {
    if (next === cell.current) return;
    cell.current = next;
    next.listeners.forEach((listener) => listener());
  };

  const open = (projectId: string, initial: DocumentState): OpenResult => {
    const { state, result } = openIn(cell.current, limit, projectId, initial);
    commit(state);
    return result;
  };

  const replace = (projectId: string, doc: DocumentState) => {
    const { state, result } = replaceIn(cell.current, projectId, doc);
    commit(state);
    return result;
  };

  const subscribe = (listener: Listener) => {
    cell.current = addListener(cell.current, listener);
    return () => {
      cell.current = removeListener(cell.current, listener);
    };
  };

  return {
    open,
    close: (projectId) => commit(closeIn(cell.current, projectId)),
    replace,
    get: (projectId) => findLive(cell.current, projectId)?.core ?? null,
    clear: () => commit(clearIn(cell.current)),
    getSnapshot: () => cell.current.snapshot,
    subscribe,
  };
}
