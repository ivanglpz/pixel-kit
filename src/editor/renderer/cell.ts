export interface Cell<T> {
  readonly get: () => T;
  readonly update: (change: (current: T) => T) => void;
}

export function createCell<T>(initial: T): Cell<T> {
  const ref: { current: T } = { current: initial };
  return {
    get: () => ref.current,
    update: (change) => {
      ref.current = change(ref.current);
    },
  };
}
