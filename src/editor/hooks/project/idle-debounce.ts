const IDLE_TIMEOUT_MS = 2000;
const FALLBACK_DELAY_MS = 1;
const NO_CANCEL = () => undefined;

export interface IdleDebounce {
  readonly schedule: () => void;
  readonly cancel: () => void;
}

interface IdleDebounceCell {
  timer: ReturnType<typeof setTimeout> | null;
  cancelIdle: () => void;
}

function runWhenIdle(task: () => void): () => void {
  if (typeof requestIdleCallback === "function") {
    const handle = requestIdleCallback(task, { timeout: IDLE_TIMEOUT_MS });
    return () => cancelIdleCallback(handle);
  }
  const handle = setTimeout(task, FALLBACK_DELAY_MS);
  return () => clearTimeout(handle);
}

export function createIdleDebounce(
  task: () => void,
  delayMs: number,
): IdleDebounce {
  const cell: { current: IdleDebounceCell } = {
    current: { timer: null, cancelIdle: NO_CANCEL },
  };

  const cancel = () => {
    if (cell.current.timer !== null) clearTimeout(cell.current.timer);
    cell.current = { ...cell.current, timer: null };
    cell.current.cancelIdle();
    cell.current = { ...cell.current, cancelIdle: NO_CANCEL };
  };

  const schedule = () => {
    cancel();
    cell.current = {
      ...cell.current,
      timer: setTimeout(() => {
        cell.current = {
          ...cell.current,
          timer: null,
          cancelIdle: runWhenIdle(() => {
            cell.current = { ...cell.current, cancelIdle: NO_CANCEL };
            task();
          }),
        };
      }, delayMs),
    };
  };

  return { schedule, cancel };
}
