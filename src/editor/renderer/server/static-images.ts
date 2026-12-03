import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import type { DrawableImage, DrawImageEntry, DrawImages } from "../draw/env";
import { iconRasterSize } from "../icon-bitmap";
import {
  downloadImage,
  type ImageDownload,
  type ImageDownloadLimits,
} from "./fetch-image";
import { checkImageBytes } from "./image-header";
import { pickWithinPixelBudget, type PixelBudgetPick } from "./pixel-budget";

export interface IconSource {
  readonly source: string;
  readonly width: number;
  readonly height: number;
}

export interface StaticImages {
  readonly images: DrawImages;
  readonly warnings: readonly string[];
}

interface Failure {
  readonly kind: "failed";
  readonly reason: string;
}

type Decoded =
  | { readonly kind: "ready"; readonly image: DrawableImage }
  | Failure;

type Checked =
  | {
      readonly kind: "checked";
      readonly bytes: Buffer;
      readonly pixels: number;
    }
  | Failure;

interface CheckedSource {
  readonly key: string;
  readonly bytes: Buffer;
  readonly pixels: number;
}

interface LoadedSource {
  readonly key: string;
  readonly decoded: Decoded;
}

const DOWNLOAD_LIMITS: ImageDownloadLimits = {
  timeoutMs: 5_000,
  maxBytes: 10 * 1024 * 1024,
  maxRedirects: 3,
};
const MAX_IMAGES = 40;
const CONCURRENCY = 8;
const MAX_IMAGE_SIDE = 4096;
const MAX_TOTAL_IMAGE_PIXELS = 64_000_000;
const DATA_PREFIX = "data:";
const DATA_IMAGE_PREFIX = "data:image/";
const MAX_SOURCE_LABEL = 80;
const UNREADABLE: Failure = {
  kind: "failed",
  reason: "the image could not be read",
};
const OVER_BUDGET: Failure = {
  kind: "failed",
  reason: `the page's images together exceed the limit of ${MAX_TOTAL_IMAGE_PIXELS} decoded pixels`,
};

function decodePercentEncoded(payload: string): string | null {
  try {
    return decodeURIComponent(payload);
  } catch {
    return null;
  }
}

function decodeDataPayload(meta: string, payload: string): Buffer | null {
  if (meta.endsWith(";base64")) return Buffer.from(payload, "base64");
  const text = decodePercentEncoded(payload);
  return text === null ? null : Buffer.from(text, "utf8");
}

function decodeDataImage(src: string): ImageDownload {
  const comma = src.indexOf(",");
  if (!src.startsWith(DATA_IMAGE_PREFIX) || comma === -1) {
    return { kind: "failed", reason: "unsupported data URL" };
  }
  const meta = src.slice(DATA_PREFIX.length, comma);
  const bytes = decodeDataPayload(meta, src.slice(comma + 1));
  if (bytes === null) return { kind: "failed", reason: "malformed data URL" };
  if (bytes.length > DOWNLOAD_LIMITS.maxBytes) {
    return { kind: "failed", reason: "data URL is larger than the limit" };
  }
  return { kind: "ok", bytes, contentType: meta.split(";")[0] ?? null };
}

function readBytes(src: string): Promise<ImageDownload> {
  if (src.startsWith(DATA_PREFIX)) {
    return Promise.resolve(decodeDataImage(src));
  }
  return downloadImage(src, DOWNLOAD_LIMITS);
}

async function readChecked(src: string): Promise<Checked> {
  const read = await readBytes(src);
  if (read.kind === "failed") return read;
  const check = checkImageBytes(read.contentType, read.bytes, MAX_IMAGE_SIDE);
  if (check.kind === "failed") return check;
  return {
    kind: "checked",
    bytes: read.bytes,
    pixels: check.size.width * check.size.height,
  };
}

async function decodeBytes(
  bytes: Buffer,
): Promise<{ readonly kind: "ready"; readonly image: Image } | Failure> {
  try {
    return { kind: "ready", image: await loadImage(bytes) };
  } catch {
    return { kind: "failed", reason: "the file is not a readable image" };
  }
}

async function readImage(
  src: string,
): Promise<{ readonly kind: "ready"; readonly image: Image } | Failure> {
  const checked = await readChecked(src);
  if (checked.kind === "failed") return checked;
  return decodeBytes(checked.bytes);
}

async function decodeIcon(icon: IconSource): Promise<Decoded> {
  if (!icon.source.startsWith(DATA_PREFIX)) {
    return { kind: "failed", reason: "icons must be embedded data URLs" };
  }
  const decoded = await readImage(icon.source);
  if (decoded.kind === "failed") return decoded;
  const size = iconRasterSize(icon.width, icon.height);
  const canvas = createCanvas(size.width, size.height);
  canvas
    .getContext("2d")
    .drawImage(decoded.image, 0, 0, size.width, size.height);
  return { kind: "ready", image: canvas };
}

function chunk<T>(items: readonly T[], size: number): readonly T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, index * size + size),
  );
}

async function runSafely<T, R>(
  run: (item: T) => Promise<R | Failure>,
  item: T,
): Promise<R | Failure> {
  try {
    return await run(item);
  } catch {
    return UNREADABLE;
  }
}

async function mapInBatches<T, R>(
  items: readonly T[],
  map: (item: T) => Promise<R>,
): Promise<readonly R[]> {
  return chunk(items, CONCURRENCY).reduce<Promise<readonly R[]>>(
    async (previous, batch) => {
      const done = await previous;
      const mapped = await Promise.all(batch.map(map));
      return [...done, ...mapped];
    },
    Promise.resolve([]),
  );
}

async function loadInBatches<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  decode: (item: T) => Promise<Decoded>,
): Promise<readonly LoadedSource[]> {
  return mapInBatches(items, async (item) => ({
    key: keyOf(item),
    decoded: await runSafely(decode, item),
  }));
}

async function decodePick(
  pick: PixelBudgetPick<CheckedSource>,
): Promise<LoadedSource> {
  if (pick.kind === "over-budget") {
    return { key: pick.entry.key, decoded: OVER_BUDGET };
  }
  return {
    key: pick.entry.key,
    decoded: await runSafely(decodeBytes, pick.entry.bytes),
  };
}

async function loadImages(
  sources: readonly string[],
): Promise<readonly LoadedSource[]> {
  const checked = await mapInBatches(sources, async (src) => ({
    key: src,
    checked: await runSafely(readChecked, src),
  }));
  const failed = checked.flatMap(({ key, checked: result }) =>
    result.kind === "failed" ? [{ key, decoded: result }] : [],
  );
  const candidates = checked.flatMap(({ key, checked: result }) =>
    result.kind === "checked"
      ? [{ key, bytes: result.bytes, pixels: result.pixels }]
      : [],
  );
  const picks = pickWithinPixelBudget(candidates, MAX_TOTAL_IMAGE_PIXELS);
  const decoded = await mapInBatches(picks, decodePick);
  return [...decoded, ...failed];
}

function labelOf(src: string): string {
  if (src.startsWith(DATA_PREFIX)) return "an embedded data URL";
  return src.length > MAX_SOURCE_LABEL
    ? `${src.slice(0, MAX_SOURCE_LABEL)}…`
    : src;
}

function toEntry(decoded: Decoded): DrawImageEntry {
  return decoded.kind === "ready"
    ? { kind: "ready", bitmap: decoded.image }
    : { kind: "error" };
}

function createStaticImages(loaded: readonly LoadedSource[]): DrawImages {
  const entries: Readonly<Record<string, DrawImageEntry>> = Object.fromEntries(
    loaded.map(({ key, decoded }) => [key, toEntry(decoded)]),
  );
  const peek = (key: string): DrawImageEntry | null =>
    Object.hasOwn(entries, key) ? (entries[key] ?? null) : null;
  return {
    request: (src) => peek(src) ?? { kind: "error" },
    peek,
    bitmapFor: (key) => {
      const entry = peek(key);
      return entry !== null && entry.kind === "ready" ? entry.bitmap : null;
    },
  };
}

function uniqueIcons(icons: readonly IconSource[]): readonly IconSource[] {
  return icons.filter(
    (icon, index) =>
      icons.findIndex((other) => other.source === icon.source) === index,
  );
}

export async function loadStaticImages(
  imageSources: readonly string[],
  icons: readonly IconSource[],
): Promise<StaticImages> {
  const unique = [...new Set(imageSources)];
  const kept = unique.slice(0, MAX_IMAGES);
  const skipped = unique.length - kept.length;
  const [images, iconImages] = await Promise.all([
    loadImages(kept),
    loadInBatches(uniqueIcons(icons), (icon) => icon.source, decodeIcon),
  ]);
  const loaded = [...images, ...iconImages];
  const failures = loaded.flatMap(({ key, decoded }) =>
    decoded.kind === "failed"
      ? [`${labelOf(key)} was drawn as a placeholder (${decoded.reason})`]
      : [],
  );
  const limitWarning =
    skipped > 0
      ? [
          `${skipped} images past the first ${MAX_IMAGES} were drawn as placeholders`,
        ]
      : [];
  return {
    images: createStaticImages(loaded),
    warnings: [...failures, ...limitWarning],
  };
}
