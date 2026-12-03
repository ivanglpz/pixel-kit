export type ImageEntry =
  | { readonly kind: "loading" }
  | {
      readonly kind: "ready";
      readonly bitmap: ImageBitmap;
      readonly levels: Readonly<Record<number, ImageBitmap>>;
    }
  | { readonly kind: "error"; readonly failedAt: number };

export interface ImageCache {
  readonly request: (src: string) => ImageEntry;
  readonly peek: (key: string) => ImageEntry | null;
  readonly bitmapFor: (key: string, targetWidth: number) => ImageBitmap | null;
  readonly touch: (keys: readonly string[]) => void;
  readonly put: (key: string, bitmap: ImageBitmap | null) => void;
  readonly release: (keys: readonly string[]) => void;
  readonly endFrame: () => void;
  readonly settle: (
    keys: readonly string[],
    timeoutMs: number,
  ) => Promise<void>;
  readonly dispose: () => void;
}

interface Waiter {
  readonly keys: readonly string[];
  readonly resolve: () => void;
}

interface CacheCell {
  entries: Readonly<Record<string, ImageEntry>>;
  usage: Readonly<Record<string, number>>;
  inflight: Readonly<Record<string, AbortController>>;
  pinned: readonly string[];
  pendingLevels: readonly string[];
  waiters: readonly Waiter[];
  generation: number;
}

const FETCH_TIMEOUT_MS = 15_000;
const RETRY_DELAY_MS = 1_000;
const RETRY_FAILED_AFTER_MS = 30_000;
const MAX_BYTES = 192 * 1024 * 1024;
const MAX_LEVEL = 4;
const MIN_LEVEL_WIDTH = 16;
const BYTES_PER_PIXEL = 4;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => self.setTimeout(resolve, milliseconds));
}

function bitmapBytes(bitmap: ImageBitmap): number {
  return bitmap.width * bitmap.height * BYTES_PER_PIXEL;
}

function entryBytes(entry: ImageEntry): number {
  if (entry.kind !== "ready") return 0;
  return Object.values(entry.levels).reduce(
    (total, level) => total + bitmapBytes(level),
    bitmapBytes(entry.bitmap),
  );
}

function closeEntry(entry: ImageEntry) {
  if (entry.kind !== "ready") return;
  entry.bitmap.close();
  Object.values(entry.levels).forEach((level) => level.close());
}

function levelFor(bitmapWidth: number, targetWidth: number): number {
  const ratio = bitmapWidth / Math.max(targetWidth, 1);
  const level = Math.min(MAX_LEVEL, Math.max(0, Math.floor(Math.log2(ratio))));
  return bitmapWidth / 2 ** level >= MIN_LEVEL_WIDTH ? level : 0;
}

function closestBitmap(
  entry: Extract<ImageEntry, { kind: "ready" }>,
  level: number,
): ImageBitmap {
  const available = Object.keys(entry.levels)
    .map(Number)
    .filter((candidate) => candidate < level);
  if (available.length === 0) return entry.bitmap;
  return entry.levels[Math.max(...available)] ?? entry.bitmap;
}

async function fetchBitmap(
  src: string,
  signal: AbortSignal,
): Promise<ImageBitmap | null> {
  try {
    const response = await fetch(src, { mode: "cors", signal });
    if (!response.ok) return null;
    return await createImageBitmap(await response.blob());
  } catch {
    return null;
  }
}

export function createImageCache(onChange: (key: string) => void): ImageCache {
  const cell: { current: CacheCell } = {
    current: {
      entries: {},
      usage: {},
      inflight: {},
      pinned: [],
      pendingLevels: [],
      waiters: [],
      generation: 0,
    },
  };

  const peek = (key: string): ImageEntry | null =>
    Object.hasOwn(cell.current.entries, key)
      ? (cell.current.entries[key] ?? null)
      : null;

  const setEntry = (key: string, entry: ImageEntry) => {
    cell.current = {
      ...cell.current,
      entries: { ...cell.current.entries, [key]: entry },
    };
  };

  const isPending = (key: string): boolean => {
    const entry = peek(key);
    return entry === null || entry.kind === "loading";
  };

  const wakeWaiters = () => {
    const ready = cell.current.waiters.filter(
      (waiter) => !waiter.keys.some(isPending),
    );
    if (ready.length === 0) return;
    cell.current = {
      ...cell.current,
      waiters: cell.current.waiters.filter((waiter) => !ready.includes(waiter)),
    };
    ready.forEach((waiter) => waiter.resolve());
  };

  const store = (key: string, bitmap: ImageBitmap | null) => {
    const previous = peek(key);
    if (previous !== null) closeEntry(previous);
    setEntry(
      key,
      bitmap === null
        ? { kind: "error", failedAt: Date.now() }
        : { kind: "ready", bitmap, levels: {} },
    );
    onChange(key);
    wakeWaiters();
  };

  const attempt = async (src: string): Promise<ImageBitmap | null> => {
    const controller = new AbortController();
    cell.current = {
      ...cell.current,
      inflight: { ...cell.current.inflight, [src]: controller },
    };
    const timer = self.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    const bitmap = await fetchBitmap(src, controller.signal);
    self.clearTimeout(timer);
    cell.current = {
      ...cell.current,
      inflight: Object.fromEntries(
        Object.entries(cell.current.inflight).filter(
          ([, candidate]) => candidate !== controller,
        ),
      ),
    };
    return bitmap;
  };

  const isLoading = (src: string): boolean => peek(src)?.kind === "loading";

  const load = async (src: string): Promise<ImageBitmap | null> => {
    const first = await attempt(src);
    if (first !== null || !isLoading(src)) return first;
    await wait(RETRY_DELAY_MS);
    if (!isLoading(src)) return null;
    return attempt(src);
  };

  const startLoading = (src: string) => {
    setEntry(src, { kind: "loading" });
    void load(src).then((bitmap) => {
      if (!isLoading(src)) {
        bitmap?.close();
        return;
      }
      store(src, bitmap);
    });
  };

  const put = (key: string, bitmap: ImageBitmap | null) => {
    cell.current = {
      ...cell.current,
      pinned: cell.current.pinned.includes(key)
        ? cell.current.pinned
        : [...cell.current.pinned, key],
    };
    store(key, bitmap);
  };

  const request = (src: string): ImageEntry => {
    const known = peek(src);
    if (known === null) {
      if (src === "") {
        store(src, null);
        return { kind: "error", failedAt: Date.now() };
      }
      startLoading(src);
      return { kind: "loading" };
    }
    if (
      known.kind === "error" &&
      src !== "" &&
      Date.now() - known.failedAt > RETRY_FAILED_AFTER_MS
    ) {
      startLoading(src);
      return { kind: "loading" };
    }
    return known;
  };

  const createLevel = (key: string, bitmap: ImageBitmap, level: number) => {
    const levelKey = `${key}#${level}`;
    if (cell.current.pendingLevels.includes(levelKey)) return;
    cell.current = {
      ...cell.current,
      pendingLevels: [...cell.current.pendingLevels, levelKey],
    };
    createImageBitmap(bitmap, {
      resizeWidth: Math.max(1, Math.round(bitmap.width / 2 ** level)),
      resizeQuality: "medium",
    })
      .then((resized) => {
        const entry = peek(key);
        if (
          entry === null ||
          entry.kind !== "ready" ||
          entry.bitmap !== bitmap
        ) {
          resized.close();
          return;
        }
        setEntry(key, {
          ...entry,
          levels: { ...entry.levels, [level]: resized },
        });
        onChange(key);
      })
      .catch(() => undefined)
      .finally(() => {
        cell.current = {
          ...cell.current,
          pendingLevels: cell.current.pendingLevels.filter(
            (candidate) => candidate !== levelKey,
          ),
        };
      });
  };

  const bitmapFor = (key: string, targetWidth: number): ImageBitmap | null => {
    const entry = peek(key);
    if (entry === null || entry.kind !== "ready") return null;
    const level = levelFor(entry.bitmap.width, targetWidth);
    if (level === 0) return entry.bitmap;
    const existing = Object.hasOwn(entry.levels, level)
      ? entry.levels[level]
      : undefined;
    if (existing !== undefined) return existing;
    createLevel(key, entry.bitmap, level);
    return closestBitmap(entry, level);
  };

  const touch = (keys: readonly string[]) => {
    cell.current = {
      ...cell.current,
      usage: {
        ...cell.current.usage,
        ...Object.fromEntries(
          keys.map((key) => [key, cell.current.generation]),
        ),
      },
    };
  };

  const release = (keys: readonly string[]) => {
    keys.forEach((key) => {
      const entry = peek(key);
      if (entry !== null) closeEntry(entry);
      if (Object.hasOwn(cell.current.inflight, key))
        cell.current.inflight[key]?.abort();
    });
    const isKept = ([key]: readonly [string, unknown]) => !keys.includes(key);
    cell.current = {
      ...cell.current,
      entries: Object.fromEntries(
        Object.entries(cell.current.entries).filter(isKept),
      ),
    };
    cell.current = {
      ...cell.current,
      usage: Object.fromEntries(
        Object.entries(cell.current.usage).filter(isKept),
      ),
    };
    cell.current = {
      ...cell.current,
      pinned: cell.current.pinned.filter((key) => !keys.includes(key)),
    };
    cell.current = {
      ...cell.current,
      inflight: Object.fromEntries(
        Object.entries(cell.current.inflight).filter(isKept),
      ),
    };
  };

  const endFrame = () => {
    cell.current = { ...cell.current, generation: cell.current.generation + 1 };
    const entries = Object.entries(cell.current.entries);
    const total = entries.reduce(
      (sum, [, entry]) => sum + entryBytes(entry),
      0,
    );
    if (total <= MAX_BYTES) return;
    const usageOf = (key: string) =>
      Object.hasOwn(cell.current.usage, key)
        ? (cell.current.usage[key] ?? -1)
        : -1;
    const candidates = entries
      .filter(
        ([key, entry]) =>
          entry.kind === "ready" &&
          !cell.current.pinned.includes(key) &&
          usageOf(key) < cell.current.generation - 1,
      )
      .toSorted(([left], [right]) => usageOf(left) - usageOf(right));
    const evicted = candidates.reduce<{
      readonly keys: readonly string[];
      readonly remaining: number;
    }>(
      (state, [key, entry]) =>
        state.remaining <= MAX_BYTES
          ? state
          : {
              keys: [...state.keys, key],
              remaining: state.remaining - entryBytes(entry),
            },
      { keys: [], remaining: total },
    );
    release(evicted.keys);
  };

  const settle = (keys: readonly string[], timeoutMs: number) =>
    new Promise<void>((resolve) => {
      if (!keys.some(isPending)) {
        resolve();
        return;
      }
      const timer = self.setTimeout(() => {
        cell.current = {
          ...cell.current,
          waiters: cell.current.waiters.filter(
            (waiter) => waiter.keys !== keys,
          ),
        };
        resolve();
      }, timeoutMs);
      const waiter: Waiter = {
        keys,
        resolve: () => {
          self.clearTimeout(timer);
          resolve();
        },
      };
      cell.current = {
        ...cell.current,
        waiters: [...cell.current.waiters, waiter],
      };
    });

  const dispose = () => {
    cell.current.waiters.forEach((waiter) => waiter.resolve());
    cell.current = { ...cell.current, waiters: [] };
    release(Object.keys(cell.current.entries));
    Object.values(cell.current.inflight).forEach((controller) =>
      controller.abort(),
    );
  };

  return {
    request,
    peek,
    bitmapFor,
    touch,
    put,
    release,
    endFrame,
    settle,
    dispose,
  };
}
