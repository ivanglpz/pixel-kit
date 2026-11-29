import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { format, resolveConfig } from "prettier";

const API_URL = "https://api.fontsource.org/v1/fonts";
const CDN_URL = "https://cdn.jsdelivr.net";
const SUBSET = "latin";
const FONTS_DIR = "public/fonts";
const LOCK_PATH = "scripts/fonts-lock.json";
const OUTPUT_PATH = "src/editor/core/fonts/font-catalog.data.ts";
const LICENSE_FILE = "LICENSE.txt";
const FONT_BUDGET_BYTES = 20 * 1024 * 1024;
const MIN_WEIGHT = 100;
const MAX_WEIGHT = 900;
const DOWNLOAD_BATCH_SIZE = 6;
const ALLOWED_LICENSES = ["OFL-1.1", "Apache-2.0"] as const;
const TTF_MAGICS = ["00010000", "74727565"] as const;

type FontCategory =
  | "sans"
  | "serif"
  | "display"
  | "rounded"
  | "mono"
  | "pixel"
  | "handwriting";

type FontLicense = (typeof ALLOWED_LICENSES)[number];

interface CuratedFamily {
  readonly id: string;
  readonly category: FontCategory;
}

interface FontAlias {
  readonly family: string;
  readonly target: string;
}

interface LockEntry {
  readonly id: string;
  readonly version: string;
  readonly files: Readonly<Record<string, string>>;
}

interface FontMeta {
  readonly family: string;
  readonly license: FontLicense;
  readonly version: string;
  readonly weights: readonly number[];
}

interface FontFile {
  readonly weight: number;
  readonly bytes: Buffer;
  readonly sha256: string;
}

interface SyncedFamily {
  readonly id: string;
  readonly family: string;
  readonly category: FontCategory;
  readonly license: FontLicense;
  readonly version: string;
  readonly files: readonly FontFile[];
  readonly licenseText: string;
}

const FAMILIES: readonly CuratedFamily[] = [
  { id: "inter", category: "sans" },
  { id: "roboto", category: "sans" },
  { id: "open-sans", category: "sans" },
  { id: "poppins", category: "sans" },
  { id: "montserrat", category: "sans" },
  { id: "lato", category: "sans" },
  { id: "source-sans-3", category: "sans" },
  { id: "work-sans", category: "sans" },
  { id: "dm-sans", category: "sans" },
  { id: "manrope", category: "sans" },
  { id: "plus-jakarta-sans", category: "sans" },
  { id: "outfit", category: "sans" },
  { id: "space-grotesk", category: "sans" },
  { id: "ibm-plex-sans", category: "sans" },
  { id: "raleway", category: "sans" },
  { id: "figtree", category: "sans" },
  { id: "arimo", category: "sans" },
  { id: "playfair-display", category: "serif" },
  { id: "merriweather", category: "serif" },
  { id: "lora", category: "serif" },
  { id: "libre-baskerville", category: "serif" },
  { id: "eb-garamond", category: "serif" },
  { id: "dm-serif-display", category: "serif" },
  { id: "cormorant-garamond", category: "serif" },
  { id: "source-serif-4", category: "serif" },
  { id: "crimson-pro", category: "serif" },
  { id: "fredoka", category: "rounded" },
  { id: "nunito", category: "rounded" },
  { id: "m-plus-rounded-1c", category: "rounded" },
  { id: "baloo-2", category: "rounded" },
  { id: "quicksand", category: "rounded" },
  { id: "varela-round", category: "rounded" },
  { id: "comfortaa", category: "rounded" },
  { id: "rubik", category: "rounded" },
  { id: "bebas-neue", category: "display" },
  { id: "oswald", category: "display" },
  { id: "anton", category: "display" },
  { id: "archivo-black", category: "display" },
  { id: "righteous", category: "display" },
  { id: "lobster", category: "display" },
  { id: "abril-fatface", category: "display" },
  { id: "bungee", category: "display" },
  { id: "jetbrains-mono", category: "mono" },
  { id: "fira-code", category: "mono" },
  { id: "ibm-plex-mono", category: "mono" },
  { id: "space-mono", category: "mono" },
  { id: "roboto-mono", category: "mono" },
  { id: "press-start-2p", category: "pixel" },
  { id: "vt323", category: "pixel" },
  { id: "silkscreen", category: "pixel" },
  { id: "pixelify-sans", category: "pixel" },
  { id: "caveat", category: "handwriting" },
  { id: "dancing-script", category: "handwriting" },
  { id: "pacifico", category: "handwriting" },
  { id: "kalam", category: "handwriting" },
  { id: "patrick-hand", category: "handwriting" },
  { id: "permanent-marker", category: "handwriting" },
];

const ALIASES: readonly FontAlias[] = [{ family: "Arial", target: "arimo" }];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPath(value: unknown, path: readonly string[]): unknown {
  return path.reduce<unknown>(
    (current, key) => (isRecord(current) ? current[key] : undefined),
    value,
  );
}

function isLicense(value: unknown): value is FontLicense {
  return ALLOWED_LICENSES.some((license) => license === value);
}

function hasLatinTtf(meta: unknown, weight: number): boolean {
  const url = readPath(meta, [
    "variants",
    String(weight),
    "normal",
    SUBSET,
    "url",
    "ttf",
  ]);
  return typeof url === "string" && url.length > 0;
}

function parseMeta(id: string, raw: unknown, locked: LockEntry | null) {
  if (!isRecord(raw)) throw new Error(`${id}: Fontsource returned no metadata`);
  const { family, license, npmVersion, weights } = raw;
  if (typeof family !== "string") throw new Error(`${id}: no family name`);
  if (!isLicense(license)) {
    throw new Error(`${id}: license ${String(license)} is not OFL or Apache`);
  }
  if (typeof npmVersion !== "string") throw new Error(`${id}: no version`);
  if (!Array.isArray(weights)) throw new Error(`${id}: no weights`);
  const available = weights
    .filter((weight): weight is number => typeof weight === "number")
    .filter((weight) => weight >= MIN_WEIGHT && weight <= MAX_WEIGHT)
    .filter((weight) => weight % 100 === 0)
    .filter((weight) => hasLatinTtf(raw, weight))
    .toSorted((a, b) => a - b);
  if (available.length === 0) {
    throw new Error(`${id}: no ${SUBSET} ttf file for any weight`);
  }
  const meta: FontMeta = {
    family,
    license,
    version: locked?.version ?? npmVersion,
    weights: available,
  };
  return meta;
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

async function fetchBytes(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

function ttfUrl(id: string, version: string, weight: number): string {
  return `${CDN_URL}/fontsource/fonts/${id}@${version}/${SUBSET}-${weight}-normal.ttf`;
}

function licenseUrl(id: string, version: string): string {
  return `${CDN_URL}/npm/@fontsource/${id}@${version}/LICENSE`;
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isTtf(bytes: Buffer): boolean {
  const magic = bytes.subarray(0, 4).toString("hex");
  return TTF_MAGICS.some((expected) => expected === magic);
}

async function downloadFile(
  id: string,
  version: string,
  weight: number,
  locked: LockEntry | null,
): Promise<FontFile> {
  const bytes = await fetchBytes(ttfUrl(id, version, weight));
  if (!isTtf(bytes)) throw new Error(`${id} ${weight}: file is not a TTF`);
  const hash = sha256(bytes);
  const expected = locked?.files[String(weight)];
  if (expected !== undefined && expected !== hash) {
    throw new Error(`${id} ${weight}: sha256 ${hash} differs from the lock`);
  }
  return { weight, bytes, sha256: hash };
}

async function syncFamily(
  curated: CuratedFamily,
  lock: readonly LockEntry[],
): Promise<SyncedFamily> {
  const locked = lock.find((entry) => entry.id === curated.id) ?? null;
  const meta = parseMeta(
    curated.id,
    await fetchJson(`${API_URL}/${curated.id}`),
    locked,
  );
  const files = await Promise.all(
    meta.weights.map((weight) =>
      downloadFile(curated.id, meta.version, weight, locked),
    ),
  );
  const licenseText = await fetchText(licenseUrl(curated.id, meta.version));
  return {
    id: curated.id,
    family: meta.family,
    category: curated.category,
    license: meta.license,
    version: meta.version,
    files,
    licenseText,
  };
}

function batches<Item>(
  items: readonly Item[],
  size: number,
): readonly (readonly Item[])[] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, index * size + size),
  );
}

async function syncAll(
  lock: readonly LockEntry[],
): Promise<readonly SyncedFamily[]> {
  return batches(FAMILIES, DOWNLOAD_BATCH_SIZE).reduce<
    Promise<readonly SyncedFamily[]>
  >(async (previous, batch) => {
    const done = await previous;
    const synced = await Promise.all(
      batch.map((curated) => syncFamily(curated, lock)),
    );
    return [...done, ...synced];
  }, Promise.resolve([]));
}

function parseLockEntry(value: unknown): LockEntry {
  if (!isRecord(value)) throw new Error(`${LOCK_PATH}: invalid entry`);
  const { id, version, files } = value;
  if (typeof id !== "string" || typeof version !== "string") {
    throw new Error(`${LOCK_PATH}: entry without id or version`);
  }
  if (!isRecord(files)) throw new Error(`${LOCK_PATH}: ${id} has no files`);
  const hashes = Object.entries(files).flatMap(([weight, hash]) =>
    typeof hash === "string" ? [[weight, hash] as const] : [],
  );
  return { id, version, files: Object.fromEntries(hashes) };
}

async function readLock(): Promise<readonly LockEntry[]> {
  if (!existsSync(LOCK_PATH)) return [];
  const raw: unknown = JSON.parse(await readFile(LOCK_PATH, "utf8"));
  if (!Array.isArray(raw)) throw new Error(`${LOCK_PATH} is not an array`);
  return raw.map(parseLockEntry);
}

function checkBudget(families: readonly SyncedFamily[]): number {
  const total = families
    .flatMap((family) => family.files)
    .reduce((sum, file) => sum + file.bytes.length, 0);
  if (total > FONT_BUDGET_BYTES) {
    throw new Error(
      `fonts weigh ${total} bytes, over the ${FONT_BUDGET_BYTES} byte budget`,
    );
  }
  return total;
}

function checkAliases(families: readonly SyncedFamily[]) {
  ALIASES.forEach((alias) => {
    if (!families.some((family) => family.id === alias.target)) {
      throw new Error(
        `alias ${alias.family} points to missing ${alias.target}`,
      );
    }
  });
}

async function writeFamilyFiles(family: SyncedFamily) {
  const dir = join(FONTS_DIR, family.id);
  await mkdir(dir, { recursive: true });
  await Promise.all([
    ...family.files.map((file) =>
      writeFile(join(dir, `${family.id}-${file.weight}.ttf`), file.bytes),
    ),
    writeFile(join(dir, LICENSE_FILE), family.licenseText),
  ]);
}

function lockOf(families: readonly SyncedFamily[]): readonly LockEntry[] {
  return families.map((family) => ({
    id: family.id,
    version: family.version,
    files: Object.fromEntries(
      family.files.map((file) => [String(file.weight), file.sha256]),
    ),
  }));
}

function catalogSource(families: readonly SyncedFamily[]): string {
  const entries = families.map((family) => ({
    id: family.id,
    family: family.family,
    category: family.category,
    weights: family.files.map((file) => file.weight),
    license: family.license,
    version: family.version,
  }));
  return [
    'import type { FontAlias, FontCatalogEntry } from "./types";',
    "",
    `export const FONT_CATALOG = ${JSON.stringify(entries)} as const satisfies readonly FontCatalogEntry[];`,
    "",
    `export const FONT_ALIASES = ${JSON.stringify(ALIASES)} as const satisfies readonly FontAlias[];`,
    "",
  ].join("\n");
}

async function writeCatalog(families: readonly SyncedFamily[]) {
  const options = await resolveConfig(OUTPUT_PATH);
  const source = await format(catalogSource(families), {
    ...options,
    filepath: OUTPUT_PATH,
  });
  await mkdir(join(OUTPUT_PATH, ".."), { recursive: true });
  await writeFile(OUTPUT_PATH, source);
}

async function main() {
  const lock = await readLock();
  const synced = await syncAll(lock);
  const families = synced.toSorted((a, b) => a.id.localeCompare(b.id));
  checkAliases(families);
  const total = checkBudget(families);
  await Promise.all(families.map(writeFamilyFiles));
  await writeFile(LOCK_PATH, `${JSON.stringify(lockOf(families), null, 2)}\n`);
  await writeCatalog(families);
  const fileCount = families.flatMap((family) => family.files).length;
  process.stdout.write(
    `fonts: ${families.length} families, ${fileCount} files, ${total} bytes → ${FONTS_DIR}, ${OUTPUT_PATH}\n`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
