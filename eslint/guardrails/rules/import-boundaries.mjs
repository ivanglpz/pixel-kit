import { dirname, relative, resolve, sep } from "node:path";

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
    messages: { forbidden: "{{message}}" },
  },
  create(context) {
    const filePath = relative(context.cwd, context.filename)
      .split(sep)
      .join("/");
    const forbidden = (context.options[0] ?? [])
      .filter((entry) => new RegExp(entry.files).test(filePath))
      .flatMap((entry) =>
        entry.forbid.map((rule) => ({
          ...rule,
          pattern: new RegExp(rule.source),
        })),
      );
    if (forbidden.length === 0) return {};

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
      ImportDeclaration: (node) => check(node, isTypeOnlyImport(node)),
      ExportNamedDeclaration: (node) =>
        node.source && check(node, isTypeOnlyImport(node)),
      ExportAllDeclaration: (node) => check(node, node.exportKind === "type"),
      ImportExpression: (node) =>
        node.source.type === "Literal" && check({ source: node.source }, false),
    };
  },
};
