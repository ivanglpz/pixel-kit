import type { DocumentState } from "../core/document";
import { createEditorCore, type EditorCore } from "../core/session";
import { loadProject, type SerializedProject } from "../core/serializer";

export const MAX_LIVE_SESSIONS = 5;

export type Listener = () => void;

export interface SessionsSnapshot {
  readonly activeId: string | null;
  readonly liveIds: readonly string[];
}

export interface SessionRegistry {
  readonly open: (projectId: string, initial: DocumentState) => EditorCore;
  readonly close: (projectId: string) => void;
  readonly get: (projectId: string) => EditorCore | null;
  readonly getSnapshot: () => SessionsSnapshot;
  readonly subscribe: (listener: Listener) => () => void;
}

interface LiveSession {
  readonly projectId: string;
  readonly core: EditorCore;
}

interface RegistryCell {
  live: readonly LiveSession[];
  suspended: Readonly<Record<string, SerializedProject>>;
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
  suspended: SerializedProject | null,
  initial: DocumentState,
): DocumentState {
  if (suspended === null) return initial;
  const restored = loadProject(suspended);
  return restored.kind === "ok" ? restored.doc : initial;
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
  // Punto mutable del registro: las sesiones vivas, las suspendidas y los oyentes.
  const cell: RegistryCell = {
    live: [],
    suspended: {},
    snapshot: { activeId: null, liveIds: [] },
    listeners: [],
  };

  const publish = (live: readonly LiveSession[], activeId: string | null) => {
    cell.live = live;
    cell.snapshot = toSnapshot(live, activeId);
    cell.listeners.forEach((listener) => listener());
  };

  const open = (projectId: string, initial: DocumentState): EditorCore => {
    const existing =
      cell.live.find((session) => session.projectId === projectId) ?? null;
    const session: LiveSession = existing ?? {
      projectId,
      core: createEditorCore(
        restoreDocument(
          Object.hasOwn(cell.suspended, projectId)
            ? cell.suspended[projectId]
            : null,
          initial,
        ),
      ),
    };

    const others = cell.live.filter(
      (candidate) => candidate.projectId !== projectId,
    );
    const overflow = Math.max(others.length + 1 - limit, 0);
    const evicted = others.slice(0, overflow);

    cell.suspended = {
      ...withoutKey(cell.suspended, projectId),
      ...Object.fromEntries(
        evicted.map((candidate) => [
          candidate.projectId,
          candidate.core.serialize(),
        ]),
      ),
    };
    publish([...others.slice(overflow), session], projectId);
    return session.core;
  };

  const close = (projectId: string) => {
    const remaining = cell.live.filter(
      (session) => session.projectId !== projectId,
    );
    cell.suspended = withoutKey(cell.suspended, projectId);
    const activeId =
      cell.snapshot.activeId === projectId
        ? (remaining.at(-1)?.projectId ?? null)
        : cell.snapshot.activeId;
    publish(remaining, activeId);
  };

  const get = (projectId: string): EditorCore | null =>
    cell.live.find((session) => session.projectId === projectId)?.core ?? null;

  const subscribe = (listener: Listener) => {
    cell.listeners = [...cell.listeners, listener];
    return () => {
      cell.listeners = cell.listeners.filter(
        (candidate) => candidate !== listener,
      );
    };
  };

  return { open, close, get, getSnapshot: () => cell.snapshot, subscribe };
}
