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
  readonly listeners: readonly Listener[];
}

export function createListeners(options: ListenersOptions): Listeners {
  const cell: { current: ListenersCell } = { current: { listeners: [] } };

  const subscribe = (listener: Listener): (() => void) => {
    cell.current = { listeners: [...cell.current.listeners, listener] };
    if (options.storageEvents) window.addEventListener("storage", listener);
    return () => {
      cell.current = {
        listeners: cell.current.listeners.filter(
          (candidate) => candidate !== listener,
        ),
      };
      if (options.storageEvents) {
        window.removeEventListener("storage", listener);
      }
    };
  };

  return {
    subscribe,
    notify: () => cell.current.listeners.forEach((listener) => listener()),
  };
}
