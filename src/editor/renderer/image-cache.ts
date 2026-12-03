import { createCell, type Cell } from "./cell";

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
  readonly entries: Readonly<Record<string, ImageEntry>>;
  readonly usage: Readonly<Record<string, number>>;
  readonly inflight: Readonly<Record<string, AbortController>>;
  readonly pinned: readonly string[];
  readonly pendingLevels: readonly string[];
  readonly waiters: readonly Waiter[];
  readonly generation: number;
}

type CacheRef = Cell<CacheCell>;
type ChangeHandler = (key: string) => void;

const INITIAL_CACHE: CacheCell = {
  entries: {},
  usage: {},
  inflight: {},
  pinned: [],
  pendingLevels: [],
  waiters: [],
  generation: 0,
};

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

function peekEntry(ref: CacheRef, key: string): ImageEntry | null {
  const { entries } = ref.get();
  return Object.hasOwn(entries, key) ? (entries[key] ?? null) : null;
}

function setEntry(ref: CacheRef, key: string, entry: ImageEntry) {
  ref.update((current) => ({
    ...current,
    entries: { ...current.entries, [key]: entry },
  }));
}

function isPending(ref: CacheRef, key: string): boolean {
  const entry = peekEntry(ref, key);
  return entry === null || entry.kind === "loading";
}

function isLoading(ref: CacheRef, src: string): boolean {
  return peekEntry(ref, src)?.kind === "loading";
}

function wakeWaiters(ref: CacheRef) {
  const ready = ref
    .get()
    .waiters.filter(
      (waiter) => !waiter.keys.some((key) => isPending(ref, key)),
    );
  if (ready.length === 0) return;
  ref.update((current) => ({
    ...current,
    waiters: current.waiters.filter((waiter) => !ready.includes(waiter)),
  }));
  ready.forEach((waiter) => waiter.resolve());
}

function storeEntry(
  ref: CacheRef,
  onChange: ChangeHandler,
  key: string,
  bitmap: ImageBitmap | null,
) {
  const previous = peekEntry(ref, key);
  if (previous !== null) closeEntry(previous);
  setEntry(
    ref,
    key,
    bitmap === null
      ? { kind: "error", failedAt: Date.now() }
      : { kind: "ready", bitmap, levels: {} },
  );
  onChange(key);
  wakeWaiters(ref);
}

async function attempt(
  ref: CacheRef,
  src: string,
): Promise<ImageBitmap | null> {
  const controller = new AbortController();
  ref.update((current) => ({
    ...current,
    inflight: { ...current.inflight, [src]: controller },
  }));
  const timer = self.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const bitmap = await fetchBitmap(src, controller.signal);
  self.clearTimeout(timer);
  ref.update((current) => ({
    ...current,
    inflight: Object.fromEntries(
      Object.entries(current.inflight).filter(
        ([, candidate]) => candidate !== controller,
      ),
    ),
  }));
  return bitmap;
}

async function loadImage(
  ref: CacheRef,
  src: string,
): Promise<ImageBitmap | null> {
  const first = await attempt(ref, src);
  if (first !== null || !isLoading(ref, src)) return first;
  await wait(RETRY_DELAY_MS);
  if (!isLoading(ref, src)) return null;
  return attempt(ref, src);
}

function startLoading(ref: CacheRef, onChange: ChangeHandler, src: string) {
  setEntry(ref, src, { kind: "loading" });
  void loadImage(ref, src).then((bitmap) => {
    if (!isLoading(ref, src)) {
      bitmap?.close();
      return;
    }
    storeEntry(ref, onChange, src, bitmap);
  });
}

function putEntry(
  ref: CacheRef,
  onChange: ChangeHandler,
  key: string,
  bitmap: ImageBitmap | null,
) {
  ref.update((current) => ({
    ...current,
    pinned: current.pinned.includes(key)
      ? current.pinned
      : [...current.pinned, key],
  }));
  storeEntry(ref, onChange, key, bitmap);
}

function shouldRetry(known: ImageEntry, src: string): boolean {
  return (
    known.kind === "error" &&
    src !== "" &&
    Date.now() - known.failedAt > RETRY_FAILED_AFTER_MS
  );
}

function requestImage(
  ref: CacheRef,
  onChange: ChangeHandler,
  src: string,
): ImageEntry {
  const known = peekEntry(ref, src);
  if (known === null && src === "") {
    storeEntry(ref, onChange, src, null);
    return { kind: "error", failedAt: Date.now() };
  }
  if (known === null || shouldRetry(known, src)) {
    startLoading(ref, onChange, src);
    return { kind: "loading" };
  }
  return known;
}

function attachLevel(
  ref: CacheRef,
  onChange: ChangeHandler,
  key: string,
  source: ImageBitmap,
  level: number,
  resized: ImageBitmap,
) {
  const entry = peekEntry(ref, key);
  if (entry === null || entry.kind !== "ready" || entry.bitmap !== source) {
    resized.close();
    return;
  }
  setEntry(ref, key, {
    ...entry,
    levels: { ...entry.levels, [level]: resized },
  });
  onChange(key);
}

function createLevel(
  ref: CacheRef,
  onChange: ChangeHandler,
  key: string,
  bitmap: ImageBitmap,
  level: number,
) {
  const levelKey = `${key}#${level}`;
  if (ref.get().pendingLevels.includes(levelKey)) return;
  ref.update((current) => ({
    ...current,
    pendingLevels: [...current.pendingLevels, levelKey],
  }));
  createImageBitmap(bitmap, {
    resizeWidth: Math.max(1, Math.round(bitmap.width / 2 ** level)),
    resizeQuality: "medium",
  })
    .then((resized) => attachLevel(ref, onChange, key, bitmap, level, resized))
    .catch(() => undefined)
    .finally(() =>
      ref.update((current) => ({
        ...current,
        pendingLevels: current.pendingLevels.filter(
          (candidate) => candidate !== levelKey,
        ),
      })),
    );
}

function bitmapForKey(
  ref: CacheRef,
  onChange: ChangeHandler,
  key: string,
  targetWidth: number,
): ImageBitmap | null {
  const entry = peekEntry(ref, key);
  if (entry === null || entry.kind !== "ready") return null;
  const level = levelFor(entry.bitmap.width, targetWidth);
  if (level === 0) return entry.bitmap;
  const existing = Object.hasOwn(entry.levels, level)
    ? entry.levels[level]
    : undefined;
  if (existing !== undefined) return existing;
  createLevel(ref, onChange, key, entry.bitmap, level);
  return closestBitmap(entry, level);
}

function touchKeys(ref: CacheRef, keys: readonly string[]) {
  ref.update((current) => ({
    ...current,
    usage: {
      ...current.usage,
      ...Object.fromEntries(keys.map((key) => [key, current.generation])),
    },
  }));
}

function releaseKeys(ref: CacheRef, keys: readonly string[]) {
  const { inflight } = ref.get();
  keys.forEach((key) => {
    const entry = peekEntry(ref, key);
    if (entry !== null) closeEntry(entry);
    if (Object.hasOwn(inflight, key)) inflight[key]?.abort();
  });
  const isKept = ([key]: readonly [string, unknown]) => !keys.includes(key);
  ref.update((current) => ({
    ...current,
    entries: Object.fromEntries(Object.entries(current.entries).filter(isKept)),
    usage: Object.fromEntries(Object.entries(current.usage).filter(isKept)),
    pinned: current.pinned.filter((key) => !keys.includes(key)),
    inflight: Object.fromEntries(
      Object.entries(current.inflight).filter(isKept),
    ),
  }));
}

function evictionKeys(state: CacheCell): readonly string[] {
  const entries = Object.entries(state.entries);
  const total = entries.reduce((sum, [, entry]) => sum + entryBytes(entry), 0);
  if (total <= MAX_BYTES) return [];
  const usageOf = (key: string) =>
    Object.hasOwn(state.usage, key) ? (state.usage[key] ?? -1) : -1;
  const candidates = entries
    .filter(
      ([key, entry]) =>
        entry.kind === "ready" &&
        !state.pinned.includes(key) &&
        usageOf(key) < state.generation - 1,
    )
    .toSorted(([left], [right]) => usageOf(left) - usageOf(right));
  return candidates.reduce<{
    readonly keys: readonly string[];
    readonly remaining: number;
  }>(
    (acc, [key, entry]) =>
      acc.remaining <= MAX_BYTES
        ? acc
        : {
            keys: [...acc.keys, key],
            remaining: acc.remaining - entryBytes(entry),
          },
    { keys: [], remaining: total },
  ).keys;
}

function endCacheFrame(ref: CacheRef) {
  ref.update((current) => ({ ...current, generation: current.generation + 1 }));
  const evicted = evictionKeys(ref.get());
  if (evicted.length > 0) releaseKeys(ref, evicted);
}

function settleKeys(
  ref: CacheRef,
  keys: readonly string[],
  timeoutMs: number,
): Promise<void> {
  return new Promise<void>((resolve) => {
    if (!keys.some((key) => isPending(ref, key))) {
      resolve();
      return;
    }
    const timer = self.setTimeout(() => {
      ref.update((current) => ({
        ...current,
        waiters: current.waiters.filter((waiter) => waiter.keys !== keys),
      }));
      resolve();
    }, timeoutMs);
    const waiter: Waiter = {
      keys,
      resolve: () => {
        self.clearTimeout(timer);
        resolve();
      },
    };
    ref.update((current) => ({
      ...current,
      waiters: [...current.waiters, waiter],
    }));
  });
}

function disposeCache(ref: CacheRef) {
  ref.get().waiters.forEach((waiter) => waiter.resolve());
  ref.update((current) => ({ ...current, waiters: [] }));
  releaseKeys(ref, Object.keys(ref.get().entries));
  Object.values(ref.get().inflight).forEach((controller) => controller.abort());
}

export function createImageCache(onChange: ChangeHandler): ImageCache {
  const ref = createCell(INITIAL_CACHE);
  return {
    request: (src) => requestImage(ref, onChange, src),
    peek: (key) => peekEntry(ref, key),
    bitmapFor: (key, targetWidth) =>
      bitmapForKey(ref, onChange, key, targetWidth),
    touch: (keys) => touchKeys(ref, keys),
    put: (key, bitmap) => putEntry(ref, onChange, key, bitmap),
    release: (keys) => releaseKeys(ref, keys),
    endFrame: () => endCacheFrame(ref),
    settle: (keys, timeoutMs) => settleKeys(ref, keys, timeoutMs),
    dispose: () => disposeCache(ref),
  };
}
