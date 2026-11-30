import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, extname, posix, resolve } from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const SOURCE_ROOT = "src";
const ALIAS = "@/";
const CODE_EXTENSIONS = [".ts", ".tsx", ".mts", ".mjs", ".js"];
const RESOLVE_SUFFIXES = [
  "",
  ".ts",
  ".tsx",
  ".mts",
  ".mjs",
  ".js",
  "/index.ts",
  "/index.tsx",
];
const SPECIFIER_CALLS = new Set([
  "require",
  "vi.mock",
  "vi.doMock",
  "vi.unmock",
  "vi.importActual",
  "vi.importMock",
]);

function fail(message) {
  console.error(message);
  process.exit(1);
}

function readMapping(path) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  const pairs = Array.isArray(raw) ? raw : Object.entries(raw);
  return new Map(
    pairs.map(([from, to]) => [posix.normalize(from), posix.normalize(to)]),
  );
}

function validateMapping(mapping) {
  const targets = new Set();
  mapping.forEach((to, from) => {
    if (!existsSync(resolve(ROOT, from))) fail(`No existe el origen: ${from}`);
    if (!statSync(resolve(ROOT, from)).isFile()) {
      fail(`El origen no es un archivo: ${from}`);
    }
    if (existsSync(resolve(ROOT, to))) fail(`El destino ya existe: ${to}`);
    if (targets.has(to)) fail(`Destino repetido: ${to}`);
    targets.add(to);
  });
}

function listCodeFiles() {
  return execFileSync("git", ["ls-files", "-z"], {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split("\0")
    .filter((file) => CODE_EXTENSIONS.includes(extname(file)))
    .filter((file) => existsSync(resolve(ROOT, file)));
}

function stripScriptExtension(path) {
  const extension = extname(path);
  return CODE_EXTENSIONS.includes(extension)
    ? path.slice(0, -extension.length)
    : path;
}

function specifierBase(specifier, importer) {
  if (specifier.startsWith(ALIAS)) {
    return posix.join(SOURCE_ROOT, specifier.slice(ALIAS.length));
  }
  if (specifier.startsWith(".")) {
    return posix.join(posix.dirname(importer), specifier);
  }
  return null;
}

function resolveSpecifier(specifier, importer, files) {
  const base = specifierBase(specifier, importer);
  if (base === null) return null;
  const match = RESOLVE_SUFFIXES.map((suffix) => `${base}${suffix}`).find(
    (path) => files.has(path),
  );
  return match ?? null;
}

function formatSpecifier(original, importerPath, targetPath) {
  const keepsExtension = CODE_EXTENSIONS.includes(extname(original));
  const pointsToIndex =
    !/\/index(\.\w+)?$/.test(original) && /\/index\.\w+$/.test(targetPath);
  const withExtension = keepsExtension
    ? targetPath
    : stripScriptExtension(targetPath);
  const target = pointsToIndex ? posix.dirname(targetPath) : withExtension;
  const importerDir = posix.dirname(importerPath);
  const sameDir = posix.dirname(targetPath) === importerDir && !pointsToIndex;
  if (sameDir) return `./${posix.basename(target)}`;
  const insideSource = (path) => path.startsWith(`${SOURCE_ROOT}/`);
  if (insideSource(importerPath) && insideSource(targetPath)) {
    return `${ALIAS}${target.slice(SOURCE_ROOT.length + 1)}`;
  }
  const relativePath = posix.relative(importerDir, target);
  return relativePath.startsWith(".") ? relativePath : `./${relativePath}`;
}

function calleeName(expression) {
  if (ts.isIdentifier(expression)) return expression.text;
  if (
    ts.isPropertyAccessExpression(expression) &&
    ts.isIdentifier(expression.expression)
  ) {
    return `${expression.expression.text}.${expression.name.text}`;
  }
  return null;
}

function collectSpecifiers(sourceFile) {
  const found = [];
  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      found.push(node.moduleSpecifier);
    }
    if (ts.isCallExpression(node) && node.arguments.length > 0) {
      const [first] = node.arguments;
      const isDynamicImport =
        node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const name = calleeName(node.expression);
      if (
        (isDynamicImport || (name !== null && SPECIFIER_CALLS.has(name))) &&
        ts.isStringLiteralLike(first)
      ) {
        found.push(first);
      }
    }
    if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    ) {
      found.push(node.argument.literal);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

function scriptKind(path) {
  if (path.endsWith(".tsx")) return ts.ScriptKind.TSX;
  if (path.endsWith(".ts") || path.endsWith(".mts")) return ts.ScriptKind.TS;
  return ts.ScriptKind.JS;
}

function planFile(path, mapping, files) {
  const newPath = mapping.get(path) ?? path;
  const text = readFileSync(resolve(ROOT, path), "utf8");
  const sourceFile = ts.createSourceFile(
    path,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(path),
  );
  const importerMoved = newPath !== path;
  const literals = collectSpecifiers(sourceFile);
  const unresolved = literals
    .map((literal) => literal.text)
    .filter(
      (specifier) =>
        importerMoved &&
        specifier.startsWith(".") &&
        resolveSpecifier(specifier, path, files) === null,
    )
    .map((specifier) => `${path}: ${specifier}`);
  const edits = literals.flatMap((literal) => {
    const specifier = literal.text;
    const target = resolveSpecifier(specifier, path, files);
    if (target === null) return [];
    const targetMoved = mapping.has(target);
    if (!targetMoved && !(importerMoved && specifier.startsWith(".")))
      return [];
    const next = formatSpecifier(
      specifier,
      newPath,
      mapping.get(target) ?? target,
    );
    if (next === specifier) return [];
    return [
      {
        start: literal.getStart(sourceFile) + 1,
        end: literal.getEnd() - 1,
        next,
      },
    ];
  });
  return { path, text, edits, unresolved };
}

function applyPlan({ path, text, edits }) {
  const updated = edits
    .toSorted((left, right) => right.start - left.start)
    .reduce(
      (current, edit) =>
        current.slice(0, edit.start) + edit.next + current.slice(edit.end),
      text,
    );
  writeFileSync(resolve(ROOT, path), updated);
}

function moveFile(from, to) {
  mkdirSync(dirname(resolve(ROOT, to)), { recursive: true });
  execFileSync("git", ["mv", from, to], { cwd: ROOT });
}

const mappingPath = process.argv[2];
if (!mappingPath) fail("Uso: node scripts/move-files.mjs <mapping.json>");

const mapping = readMapping(mappingPath);
validateMapping(mapping);
const codeFiles = listCodeFiles();
const fileSet = new Set(codeFiles);
const plans = codeFiles
  .map((path) => planFile(path, mapping, fileSet))
  .filter((plan) => plan.edits.length > 0 || plan.unresolved.length > 0);
const unresolved = plans.flatMap((plan) => plan.unresolved);
if (unresolved.length > 0) {
  fail(
    `Imports relativos que el script no sabe reescribir (no son código o no existen):\n${unresolved.join("\n")}`,
  );
}
plans.forEach(applyPlan);
const touched = plans.map((plan) => mapping.get(plan.path) ?? plan.path);
mapping.forEach((to, from) => moveFile(from, to));
const toFormat = [...new Set([...touched, ...mapping.values()])].filter(
  (path) => CODE_EXTENSIONS.includes(extname(path)),
);
if (toFormat.length > 0) {
  execFileSync(
    "pnpm",
    ["exec", "prettier", "--write", "--log-level", "warn", ...toFormat],
    {
      cwd: ROOT,
      stdio: "inherit",
    },
  );
}
console.log(
  `Movidos ${mapping.size} archivos; ${touched.length} con imports reescritos.`,
);
