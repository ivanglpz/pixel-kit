const COLLECTIONS = ["Map", "WeakMap", "Set", "WeakSet"];
const READONLY_TYPES = ["ReadonlyMap", "ReadonlySet"];
const FUNCTION_TYPES = [
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
];

function isModuleLevel(ancestors) {
  return !ancestors.some((ancestor) => FUNCTION_TYPES.includes(ancestor.type));
}

function isReadonlyDeclaration(node) {
  const parent = node.parent;
  if (parent.type !== "VariableDeclarator" || parent.init !== node) {
    return false;
  }
  const annotation = parent.id.typeAnnotation?.typeAnnotation;
  return (
    annotation !== undefined &&
    annotation.type === "TSTypeReference" &&
    annotation.typeName.type === "Identifier" &&
    READONLY_TYPES.includes(annotation.typeName.name)
  );
}

export const noModuleCache = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      moduleCache:
        "Map/Set mutable a nivel de módulo: es estado compartido entre sesiones del editor y sobrevive al cerrar el proyecto. Créalo en el closure de la sesión (EditorSnapshot.caches con createComponentCaches, o el closure de connectCore/createInputController). Ver src/editor/core/components/caches.ts.",
    },
  },
  create(context) {
    return {
      NewExpression(node) {
        if (
          node.callee.type !== "Identifier" ||
          !COLLECTIONS.includes(node.callee.name)
        ) {
          return;
        }
        if (!isModuleLevel(context.sourceCode.getAncestors(node))) return;
        if (isReadonlyDeclaration(node)) return;
        context.report({ node, messageId: "moduleCache" });
      },
    };
  },
};
