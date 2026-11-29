import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ICONIFY_SCOPE = "@iconify-json/";
const SVGL_CATALOG_ID = "svgl";
const SVGL_DATA_PATH = "src/editor/icon-catalogs/data/svgl.json";
const OUTPUT_PATH = "src/editor/icon-catalogs/data/icon-index.json";

interface IndexEntry {
  readonly id: string;
  readonly version: string;
  readonly total: number;
  readonly names: readonly string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8"));
}

async function iconifyPrefixes(): Promise<readonly string[]> {
  const manifest = await readJson("package.json");
  if (!isRecord(manifest) || !isRecord(manifest.dependencies)) {
    throw new Error("package.json has no dependencies");
  }
  return Object.keys(manifest.dependencies)
    .filter((name) => name.startsWith(ICONIFY_SCOPE))
    .map((name) => name.slice(ICONIFY_SCOPE.length));
}

function visibleIconNames(icons: Record<string, unknown>): readonly string[] {
  return Object.entries(icons)
    .filter(([, icon]) => !(isRecord(icon) && icon.hidden === true))
    .map(([name]) => name)
    .toSorted();
}

async function iconifyEntry(prefix: string): Promise<IndexEntry> {
  const folder = join("node_modules", "@iconify-json", prefix);
  const [manifest, info, set] = await Promise.all([
    readJson(join(folder, "package.json")),
    readJson(join(folder, "info.json")),
    readJson(join(folder, "icons.json")),
  ]);
  if (
    !isRecord(manifest) ||
    typeof manifest.version !== "string" ||
    !isRecord(info) ||
    typeof info.total !== "number" ||
    !isRecord(set) ||
    !isRecord(set.icons)
  ) {
    throw new Error(`${ICONIFY_SCOPE}${prefix} is not an IconifyJSON package`);
  }
  return {
    id: prefix,
    version: manifest.version,
    total: info.total,
    names: visibleIconNames(set.icons),
  };
}

async function svglEntry(): Promise<IndexEntry> {
  const data = await readJson(SVGL_DATA_PATH);
  if (
    !isRecord(data) ||
    !isRecord(data.source) ||
    typeof data.source.commit !== "string" ||
    !Array.isArray(data.logos)
  ) {
    throw new Error(`${SVGL_DATA_PATH} is not svgl data`);
  }
  const names = data.logos.flatMap((logo: unknown) =>
    isRecord(logo) && typeof logo.id === "string" ? [logo.id] : [],
  );
  return {
    id: SVGL_CATALOG_ID,
    version: data.source.commit,
    total: names.length,
    names: names.toSorted(),
  };
}

async function main() {
  const prefixes = await iconifyPrefixes();
  const entries = await Promise.all([
    ...prefixes.map(iconifyEntry),
    svglEntry(),
  ]);
  const catalogs = entries.toSorted((a, b) => a.id.localeCompare(b.id));
  await writeFile(OUTPUT_PATH, `${JSON.stringify({ catalogs })}\n`);
  const names = catalogs.reduce((sum, entry) => sum + entry.names.length, 0);
  process.stdout.write(
    `icon index: ${catalogs.length} catalogs, ${names} names → ${OUTPUT_PATH}\n`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
