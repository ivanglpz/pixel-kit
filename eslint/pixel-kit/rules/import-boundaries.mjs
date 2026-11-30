import { execFileSync } from "node:child_process";
import { dirname, relative, resolve, sep } from "node:path";

const checkedZones = new Set();
const repoFilesByCwd = new Map();

function readGitFiles(cwd) {
  try {
    return execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
      { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    )
      .split("\0")
      .filter(Boolean);
  } catch {
    return null;
  }
}

function listRepoFiles(cwd) {
  if (!repoFilesByCwd.has(cwd)) {
    repoFilesByCwd.set(cwd, readGitFiles(cwd));
  }
  return repoFilesByCwd.get(cwd);
}

function findStaleZones(zones, cwd) {
  const files = listRepoFiles(cwd);
  if (files === null) return [];
  const unchecked = zones
    .map((entry) => entry.files)
    .filter((pattern) => !checkedZones.has(pattern));
  unchecked.forEach((pattern) => checkedZones.add(pattern));
  return unchecked.filter((pattern) => {
    const matcher = new RegExp(pattern);
    return !files.some((file) => matcher.test(file));
  });
}

function normalizeSource(source, filename, cwd) {
  if (source.startsWith("@/")) return `src/${source.slice(2)}`;
  if (!source.startsWith(".")) return source;
  return relative(cwd, resolve(dirname(filename), source))
    .split(sep)
    .join("/");
}

function isTypeOnlyImport(node) {
  if (node.importKind === "type" || node.exportKind === "type") return true;
  const specifiers = node.specifiers ?? [];
  return (
    specifiers.length > 0 &&
    specifiers.every(
      (specifier) =>
        specifier.importKind === "type" || specifier.exportKind === "type",
    )
  );
}

export const importBoundaries = {
  meta: {
    type: "problem",
    schema: [
      {
        type: "array",
        items: {
          type: "object",
          properties: {
            files: { type: "string" },
            forbid: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  source: { type: "string" },
                  allowTypeImports: { type: "boolean" },
                  message: { type: "string" },
                },
                required: ["source", "allowTypeImports", "message"],
                additionalProperties: false,
              },
            },
          },
          required: ["files", "forbid"],
          additionalProperties: false,
        },
      },
    ],
    messages: {
      forbidden: "{{message}}",
      staleZone:
        "La zona {{files}} de import-boundaries no matchea ningún archivo. Tras mover carpetas, una frontera que no matchea deja de proteger sin avisar. Arreglo: actualiza la regex en eslint.config.mjs a la ruta nueva. Ver: planning/internal-structure/spec.md.",
    },
  },
  create(context) {
    const filePath = relative(context.cwd, context.filename)
      .split(sep)
      .join("/");
    const zones = context.options[0] ?? [];
    const staleZones = findStaleZones(zones, context.cwd);
    const reportStaleZones = (program) =>
      staleZones.forEach((pattern) =>
        context.report({
          node: program,
          messageId: "staleZone",
          data: { files: pattern },
        }),
      );
    const forbidden = zones
      .filter((entry) => new RegExp(entry.files).test(filePath))
      .flatMap((entry) =>
        entry.forbid.map((rule) => ({
          ...rule,
          pattern: new RegExp(rule.source),
        })),
      );
    if (forbidden.length === 0) return { Program: reportStaleZones };

    const check = (node, isTypeOnly) => {
      const source = normalizeSource(
        node.source.value,
        context.filename,
        context.cwd,
      );
      forbidden
        .filter(
          (rule) =>
            rule.pattern.test(source) && !(rule.allowTypeImports && isTypeOnly),
        )
        .forEach((rule) =>
          context.report({
            node: node.source,
            messageId: "forbidden",
            data: { message: rule.message },
          }),
        );
    };

    return {
      Program: reportStaleZones,
      ImportDeclaration: (node) => check(node, isTypeOnlyImport(node)),
      ExportNamedDeclaration: (node) =>
        node.source && check(node, isTypeOnlyImport(node)),
      ExportAllDeclaration: (node) => check(node, node.exportKind === "type"),
      ImportExpression: (node) =>
        node.source.type === "Literal" && check({ source: node.source }, false),
    };
  },
};
