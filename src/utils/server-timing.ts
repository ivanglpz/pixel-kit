export interface ServerTiming {
  readonly measure: <Result>(
    name: string,
    run: () => Result | Promise<Result>,
  ) => Promise<Result>;
}

interface TimingHeaderTarget {
  readonly appendHeader: (name: string, value: string) => unknown;
}

function formatEntry(name: string, startedAt: number): string {
  return `${name};dur=${(performance.now() - startedAt).toFixed(1)}`;
}

export function createServerTiming(target: TimingHeaderTarget): ServerTiming {
  return {
    measure: async (name, run) => {
      const startedAt = performance.now();
      try {
        return await run();
      } finally {
        target.appendHeader("Server-Timing", formatEntry(name, startedAt));
      }
    },
  };
}

export const NO_SERVER_TIMING: ServerTiming = {
  measure: async (_name, run) => run(),
};
