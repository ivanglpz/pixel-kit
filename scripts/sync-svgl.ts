import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import ts from "typescript";

const DEFAULT_REF = "d11faf16e695c805b87920c496a1746401e23e4b";
const REPO = "pheralb/svgl";
const DATA_PATH = "src/data/svgs.ts";
const LIBRARY_PREFIX = "/library/";
const STATIC_DIR = "static";
const OUTPUT_PATH = "src/editor/icon-catalogs/data/svgl.json";
const MAX_SVG_BYTES = 1_000_000;
const DOWNLOAD_BATCH_SIZE = 8;
const XML_PROLOG = /^<\?xml[^>]*\?>\s*/;
const SCRIPT_ELEMENT = /<script\b[^>]*\/>|<script\b[\s\S]*?<\/script\s*>/gi;
const FROM_JSON_FLAG = "--from-json";
const NOTICE =
  "Logos are trademarks of their respective owners. Use them according to each brand's guidelines.";

type VariantKind =
  | "default"
  | "light"
  | "dark"
  | "wordmark"
  | "wordmark-light"
  | "wordmark-dark";

type SvgSource = string | { readonly light: string; readonly dark: string };

interface ParsedLogo {
  readonly title: string;
  readonly categories: readonly string[];
  readonly url: string | null;
  readonly route: SvgSource | null;
  readonly wordmark: SvgSource | null;
}

interface VariantPath {
  readonly kind: VariantKind;
  readonly path: string;
}

interface SyncedVariant {
  readonly kind: VariantKind;
  readonly svg: string;
}

interface SyncedLogo {
  readonly id: string;
  readonly title: string;
  readonly categories: readonly string[];
  readonly url: string | null;
  readonly variants: readonly SyncedVariant[];
}

interface SvglSource {
  readonly repo: string;
  readonly commit: string;
  readonly syncedAt: string;
  readonly codeLicense: string;
  readonly notice: string;
}

interface SvglOutput {
  readonly source: SvglSource;
  readonly logos: readonly SyncedLogo[];
}

function readRef(args: readonly string[]): string {
  const index = args.indexOf("--ref");
  if (index === -1) return DEFAULT_REF;
  const ref = args[index + 1];
  if (ref === undefined || !/^[0-9a-f]{40}$/.test(ref)) {
    throw new Error("--ref needs a full 40-character commit sha");
  }
  return ref;
}

function rawUrl(ref: string, path: string): string {
  return `https://raw.githubusercontent.com/${REPO}/${ref}/${path}`;
}

async function downloadText(url: string): Promise<string | null> {
  const response = await fetch(url);
  if (!response.ok) return null;
  return response.text();
}

function propertyName(property: ts.ObjectLiteralElementLike): string | null {
  if (!ts.isPropertyAssignment(property)) return null;
  const { name } = property;
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text;
  return null;
}

function readProperty(
  node: ts.ObjectLiteralExpression,
  key: string,
): ts.Expression | null {
  const property = node.properties.find(
    (candidate) => propertyName(candidate) === key,
  );
  return property !== undefined && ts.isPropertyAssignment(property)
    ? property.initializer
    : null;
}

function readString(node: ts.Expression | null): string | null {
  if (node === null) return null;
  return ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)
    ? node.text
    : null;
}

function readStringArray(node: ts.Expression | null): readonly string[] {
  if (node === null) return [];
  const single = readString(node);
  if (single !== null) return [single];
  if (!ts.isArrayLiteralExpression(node)) return [];
  return node.elements.flatMap((element) => {
    const value = readString(element);
    return value === null ? [] : [value];
  });
}

function readSource(node: ts.Expression | null): SvgSource | null {
  if (node === null) return null;
  const single = readString(node);
  if (single !== null) return single;
  if (!ts.isObjectLiteralExpression(node)) return null;
  const light = readString(readProperty(node, "light"));
  const dark = readString(readProperty(node, "dark"));
  return light === null || dark === null ? null : { light, dark };
}

function readLogo(node: ts.Expression): ParsedLogo | null {
  if (!ts.isObjectLiteralExpression(node)) return null;
  const title = readString(readProperty(node, "title"));
  if (title === null) return null;
  return {
    title,
    categories: readStringArray(readProperty(node, "category")),
    url: readString(readProperty(node, "url")),
    route: readSource(readProperty(node, "route")),
    wordmark: readSource(readProperty(node, "wordmark")),
  };
}

function findLogosArray(
  source: ts.SourceFile,
): ts.ArrayLiteralExpression | null {
  const declarations = source.statements.flatMap((statement) =>
    ts.isVariableStatement(statement)
      ? Array.from(statement.declarationList.declarations)
      : [],
  );
  const declaration = declarations.find(
    (candidate) =>
      ts.isIdentifier(candidate.name) &&
      candidate.name.text === "svgs" &&
      candidate.initializer !== undefined &&
      ts.isArrayLiteralExpression(candidate.initializer),
  );
  const initializer = declaration?.initializer;
  return initializer !== undefined && ts.isArrayLiteralExpression(initializer)
    ? initializer
    : null;
}

function parseLogos(code: string): readonly ParsedLogo[] {
  const source = ts.createSourceFile(
    DATA_PATH,
    code,
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TS,
  );
  const array = findLogosArray(source);
  if (array === null) throw new Error(`No "svgs" array in ${DATA_PATH}`);
  return array.elements.flatMap((element) => {
    const logo = readLogo(element);
    return logo === null ? [] : [logo];
  });
}

function sourcePaths(
  source: SvgSource | null,
  single: VariantKind,
  light: VariantKind,
  dark: VariantKind,
): readonly VariantPath[] {
  if (source === null) return [];
  if (typeof source === "string") return [{ kind: single, path: source }];
  return [
    { kind: light, path: source.light },
    { kind: dark, path: source.dark },
  ];
}

function variantPaths(logo: ParsedLogo): readonly VariantPath[] {
  return [
    ...sourcePaths(logo.route, "default", "light", "dark"),
    ...sourcePaths(
      logo.wordmark,
      "wordmark",
      "wordmark-light",
      "wordmark-dark",
    ),
  ].filter((variant) => variant.path.startsWith(LIBRARY_PREFIX));
}

function slugify(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function uniqueIds(titles: readonly string[]): readonly string[] {
  return titles.reduce<readonly string[]>((ids, title) => {
    const base = slugify(title) || "logo";
    const count = ids.filter(
      (id) => id === base || id.startsWith(`${base}--`),
    ).length;
    return [...ids, count === 0 ? base : `${base}--${count + 1}`];
  }, []);
}

function stripScripts(svg: string): string {
  const stripped = svg.replace(SCRIPT_ELEMENT, "");
  return stripped === svg ? svg : stripScripts(stripped);
}

function cleanSvg(text: string): string | null {
  const trimmed = stripScripts(text.trim().replace(XML_PROLOG, ""));
  if (Buffer.byteLength(trimmed) > MAX_SVG_BYTES) return null;
  return trimmed.startsWith("<svg") ? trimmed : null;
}

function cleanLogo(logo: SyncedLogo): SyncedLogo | null {
  const variants = logo.variants.flatMap((variant) => {
    const svg = cleanSvg(variant.svg);
    return svg === null ? [] : [{ kind: variant.kind, svg }];
  });
  return variants.length === 0 ? null : { ...logo, variants };
}

function cleanLogos(logos: readonly SyncedLogo[]): readonly SyncedLogo[] {
  return logos.flatMap((logo) => {
    const cleaned = cleanLogo(logo);
    return cleaned === null ? [] : [cleaned];
  });
}

async function downloadVariant(
  ref: string,
  variant: VariantPath,
): Promise<SyncedVariant | null> {
  const text = await downloadText(rawUrl(ref, `${STATIC_DIR}${variant.path}`));
  const svg = text === null ? null : cleanSvg(text);
  return svg === null ? null : { kind: variant.kind, svg };
}

async function syncLogo(
  ref: string,
  logo: ParsedLogo,
  id: string,
): Promise<SyncedLogo | null> {
  const variants = await Promise.all(
    variantPaths(logo).map((variant) => downloadVariant(ref, variant)),
  );
  const present = variants.filter(
    (variant): variant is SyncedVariant => variant !== null,
  );
  if (present.length === 0) return null;
  return {
    id,
    title: logo.title,
    categories: logo.categories,
    url: logo.url,
    variants: present,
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
  ref: string,
  logos: readonly ParsedLogo[],
): Promise<readonly SyncedLogo[]> {
  const ids = uniqueIds(logos.map((logo) => logo.title));
  const entries = logos.flatMap((logo, index) => {
    const id = ids[index];
    return id === undefined ? [] : [{ logo, id }];
  });
  return batches(entries, DOWNLOAD_BATCH_SIZE).reduce<
    Promise<readonly SyncedLogo[]>
  >(async (previous, batch) => {
    const done = await previous;
    const synced = await Promise.all(
      batch.map(({ logo, id }) => syncLogo(ref, logo, id)),
    );
    return [
      ...done,
      ...synced.filter((logo): logo is SyncedLogo => logo !== null),
    ];
  }, Promise.resolve([]));
}

async function writeOutput(output: SvglOutput) {
  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(output)}\n`);
  process.stdout.write(`svgl: ${output.logos.length} logos → ${OUTPUT_PATH}\n`);
}

async function download(ref: string): Promise<SvglOutput> {
  const code = await downloadText(rawUrl(ref, DATA_PATH));
  if (code === null) throw new Error(`Couldn't download ${DATA_PATH}@${ref}`);
  const logos = await syncAll(ref, parseLogos(code));
  return {
    source: {
      repo: REPO,
      commit: ref,
      syncedAt: new Date().toISOString().slice(0, 10),
      codeLicense: "MIT",
      notice: NOTICE,
    },
    logos: logos.toSorted((a, b) => a.id.localeCompare(b.id)),
  };
}

async function readExisting(ref: string): Promise<SvglOutput> {
  const output: SvglOutput = JSON.parse(await readFile(OUTPUT_PATH, "utf8"));
  if (output.source.commit !== ref) {
    throw new Error(
      `${OUTPUT_PATH} was synced from ${output.source.commit}, not ${ref}`,
    );
  }
  return { source: output.source, logos: cleanLogos(output.logos) };
}

async function main() {
  const args = process.argv.slice(2);
  const ref = readRef(args);
  const output = args.includes(FROM_JSON_FLAG)
    ? await readExisting(ref)
    : await download(ref);
  await writeOutput(output);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
