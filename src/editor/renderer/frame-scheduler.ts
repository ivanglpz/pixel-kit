import { createCell } from "./cell";
export interface Scheduler {
  readonly schedule: () => void;
  readonly cancel: () => void;
}

interface SchedulerState {
  readonly isScheduled: boolean;
  readonly handle: number;
}

function requestFrame(callback: () => void): number {
  if (typeof requestAnimationFrame === "function") {
    return requestAnimationFrame(callback);
  }
  return self.setTimeout(callback, 16);
}

function cancelFrame(handle: number) {
  if (typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(handle);
    return;
  }
  self.clearTimeout(handle);
}

export function createScheduler(
  task: () => boolean,
  onFault: (error: unknown) => void,
): Scheduler {
  const state = createCell<SchedulerState>({ isScheduled: false, handle: 0 });

  const run = () => {
    state.update((s) => ({ ...s, isScheduled: false }));
    try {
      if (task()) schedule();
    } catch (error) {
      onFault(error);
    }
  };

  const schedule = () => {
    if (state.get().isScheduled) return;
    state.update(() => ({ isScheduled: true, handle: requestFrame(run) }));
  };

  const cancel = () => {
    cancelFrame(state.get().handle);
    state.update((s) => ({ ...s, isScheduled: false }));
  };

  return { schedule, cancel };
}
