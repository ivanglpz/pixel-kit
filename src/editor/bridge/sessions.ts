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
  live: readonly LiveSession[];
  suspended: Readonly<Record<string, SuspendedSession>>;
  snapshot: SessionsSnapshot;
  listeners: readonly Listener[];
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

export function createSessionRegistry(limit: number): SessionRegistry {
  const cell: { current: RegistryCell } = {
    current: {
      live: [],
      suspended: {},
      snapshot: { activeId: null, liveIds: [] },
      listeners: [],
    },
  };

  const publish = (live: readonly LiveSession[], activeId: string | null) => {
    cell.current = { ...cell.current, live: live };
    cell.current = { ...cell.current, snapshot: toSnapshot(live, activeId) };
    cell.current.listeners.forEach((listener) => listener());
  };

  const open = (projectId: string, initial: DocumentState): OpenResult => {
    const existing =
      cell.current.live.find((session) => session.projectId === projectId) ??
      null;
    const restoration: Restoration =
      existing === null
        ? restoreDocument(
            Object.hasOwn(cell.current.suspended, projectId)
              ? (cell.current.suspended[projectId] ?? null)
              : null,
            initial,
          )
        : { kind: "restored", doc: initial };
    if (restoration.kind === "failed") {
      return { kind: "restore-failed", reason: restoration.reason };
    }

    const session: LiveSession = existing ?? {
      projectId,
      core: createEditorCore(restoration.doc),
    };

    const others = cell.current.live.filter(
      (candidate) => candidate.projectId !== projectId,
    );
    const overflow = Math.max(others.length + 1 - limit, 0);
    const evicted = others.slice(0, overflow);

    cell.current = {
      ...cell.current,
      suspended: {
        ...withoutKey(cell.current.suspended, projectId),
        ...Object.fromEntries(
          evicted.map((candidate) => [
            candidate.projectId,
            {
              json: candidate.core.serialize(),
              hasUnsavedChanges: candidate.core.hasUnsavedChanges(),
            },
          ]),
        ),
      },
    };
    publish([...others.slice(overflow), session], projectId);
    return {
      kind: existing === null ? "created" : "reused",
      core: session.core,
    };
  };

  const close = (projectId: string) => {
    const remaining = cell.current.live.filter(
      (session) => session.projectId !== projectId,
    );
    cell.current = {
      ...cell.current,
      suspended: withoutKey(cell.current.suspended, projectId),
    };
    const activeId =
      cell.current.snapshot.activeId === projectId
        ? (remaining.at(-1)?.projectId ?? null)
        : cell.current.snapshot.activeId;
    publish(remaining, activeId);
  };

  const replace = (projectId: string, doc: DocumentState) => {
    if (!cell.current.live.some((session) => session.projectId === projectId)) {
      return null;
    }
    const core = createEditorCore(doc);
    publish(
      cell.current.live.map((session) =>
        session.projectId === projectId ? { projectId, core } : session,
      ),
      cell.current.snapshot.activeId,
    );
    return core;
  };

  const clear = () => {
    cell.current = { ...cell.current, suspended: {} };
    publish([], null);
  };

  const get = (projectId: string): EditorCore | null =>
    cell.current.live.find((session) => session.projectId === projectId)
      ?.core ?? null;

  const subscribe = (listener: Listener) => {
    cell.current = {
      ...cell.current,
      listeners: [...cell.current.listeners, listener],
    };
    return () => {
      cell.current = {
        ...cell.current,
        listeners: cell.current.listeners.filter(
          (candidate) => candidate !== listener,
        ),
      };
    };
  };

  return {
    open,
    close,
    replace,
    get,
    clear,
    getSnapshot: () => cell.current.snapshot,
    subscribe,
  };
}
