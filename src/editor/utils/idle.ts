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
  // Único punto mutable: el temporizador de la espera y la cancelación del idle pendiente.
  const cell: IdleDebounceCell = { timer: null, cancelIdle: NO_CANCEL };

  const cancel = () => {
    if (cell.timer !== null) clearTimeout(cell.timer);
    cell.timer = null;
    cell.cancelIdle();
    cell.cancelIdle = NO_CANCEL;
  };

  const schedule = () => {
    cancel();
    cell.timer = setTimeout(() => {
      cell.timer = null;
      cell.cancelIdle = runWhenIdle(() => {
        cell.cancelIdle = NO_CANCEL;
        task();
      });
    }, delayMs);
  };

  return { schedule, cancel };
}
