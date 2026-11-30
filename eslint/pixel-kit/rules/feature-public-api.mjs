import { normalizeSource, repoPath } from "../utils/paths.mjs";

const FEATURE_PATH = /^src\/features\/([^/]+)(\/.*)?$/;
const PUBLIC_ENTRY = /^\/(index(\.tsx?)?)?$/;
const MOCK_CALLS = new Set(["mock", "doMock", "importActual", "importMock"]);

function isViMockCall(node) {
  const { callee } = node;
  return (
    callee.type === "MemberExpression" &&
    callee.object.type === "Identifier" &&
    callee.object.name === "vi" &&
    callee.property.type === "Identifier" &&
    MOCK_CALLS.has(callee.property.name) &&
    node.arguments[0]?.type === "Literal"
  );
}

function featureOf(path) {
  const match = FEATURE_PATH.exec(path);
  if (match === null) return null;
  return { name: match[1], rest: match[2] ?? "" };
}

function isInternalPath(rest) {
  return rest !== "" && !PUBLIC_ENTRY.test(rest);
}

export const featurePublicApi = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      internalImport:
        "Import interno de otra feature (@/features/{{feature}}/…). Saltar su index.ts acopla a archivos que la feature puede mover o borrar. Arreglo: importa de @/features/{{feature}} y, si falta, expórtalo en su index.ts. Ver: skill feature-architecture §4.",
    },
  },
  create(context) {
    const importer = featureOf(repoPath(context));
    const check = (sourceNode) => {
      if (typeof sourceNode.value !== "string") return;
      const target = featureOf(
        normalizeSource(sourceNode.value, context.filename, context.cwd),
      );
      if (target === null || !isInternalPath(target.rest)) return;
      if (importer !== null && importer.name === target.name) return;
      context.report({
        node: sourceNode,
        messageId: "internalImport",
        data: { feature: target.name },
      });
    };

    return {
      ImportDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => node.source && check(node.source),
      ExportAllDeclaration: (node) => check(node.source),
      ImportExpression: (node) =>
        node.source.type === "Literal" && check(node.source),
      CallExpression: (node) => isViMockCall(node) && check(node.arguments[0]),
    };
  },
};
