export type Listener = () => void;

export interface ExternalStore<Snapshot> {
  readonly subscribe: (listener: Listener) => () => void;
  readonly getSnapshot: () => Snapshot;
  readonly getServerSnapshot: () => Snapshot;
}

export interface Listeners {
  readonly subscribe: (listener: Listener) => () => void;
  readonly notify: () => void;
}

interface ListenersOptions {
  readonly storageEvents: boolean;
}

interface ListenersCell {
  listeners: readonly Listener[];
}

export function createListeners(options: ListenersOptions): Listeners {
  const cell: ListenersCell = { listeners: [] };

  const subscribe = (listener: Listener): (() => void) => {
    cell.listeners = [...cell.listeners, listener];
    if (options.storageEvents) window.addEventListener("storage", listener);
    return () => {
      cell.listeners = cell.listeners.filter(
        (candidate) => candidate !== listener,
      );
      if (options.storageEvents) {
        window.removeEventListener("storage", listener);
      }
    };
  };

  return {
    subscribe,
    notify: () => cell.listeners.forEach((listener) => listener()),
  };
}
