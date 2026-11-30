const GATE_FUNCTION = "runOrGate";
const MUTATIONS = ["mutate", "mutateAsync"];

function isFunctionNode(node) {
  return (
    node.type === "ArrowFunctionExpression" ||
    node.type === "FunctionExpression"
  );
}

function calleeName(callee) {
  if (callee.type === "Identifier") return callee.name;
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.property.type === "Identifier"
  )
    return callee.property.name;
  return null;
}

function hookCallName(init) {
  if (init === null || init.type !== "CallExpression") return null;
  return init.callee.type === "Identifier" ? init.callee.name : null;
}

function isGated(ancestors) {
  return ancestors.some(
    (ancestor, index) =>
      isFunctionNode(ancestor) &&
      index > 0 &&
      ancestors[index - 1].type === "CallExpression" &&
      calleeName(ancestors[index - 1].callee) === GATE_FUNCTION &&
      ancestors[index - 1].arguments.includes(ancestor),
  );
}

export const gateAccountActions = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      ungated:
        '`{{name}}` necesita cuenta y aquí corre sin pasar por el gate: en el modo invitado devuelve 401 o hace la acción sin sesión. Arreglo: envuélvela con `useAccountGate().runOrGate("{{action}}", () => …)`. Ver: planning/guest-mode/spec.md (Guardrails).',
    },
  },
  create(context) {
    const exportSelections = new Set();
    const assetUploads = new Set();
    const visibilityChanges = new Set();

    const report = (node, name, action) => {
      if (isGated(context.sourceCode.getAncestors(node))) return;
      context.report({ node, messageId: "ungated", data: { name, action } });
    };

    return {
      VariableDeclarator(node) {
        const hook = hookCallName(node.init);
        if (hook === "useExportSelection" && node.id.type === "Identifier")
          exportSelections.add(node.id.name);
        if (hook === "useSetProjectVisibility" && node.id.type === "Identifier")
          visibilityChanges.add(node.id.name);
        if (hook !== "useAssetUploads" || node.id.type !== "ObjectPattern")
          return;
        node.id.properties.forEach((property) => {
          if (
            property.type === "Property" &&
            property.key.type === "Identifier" &&
            property.key.name === "enqueue" &&
            property.value.type === "Identifier"
          )
            assetUploads.add(property.value.name);
        });
      },
      CallExpression(node) {
        const { callee } = node;
        if (callee.type === "Identifier") {
          if (callee.name === "rasterizeActive")
            report(node, "rasterizeActive", "export");
          if (assetUploads.has(callee.name))
            report(node, callee.name, "upload");
          return;
        }
        if (
          callee.type !== "MemberExpression" ||
          callee.computed ||
          callee.object.type !== "Identifier" ||
          callee.property.type !== "Identifier" ||
          !MUTATIONS.includes(callee.property.name)
        )
          return;
        const owner = callee.object.name;
        const name = `${owner}.${callee.property.name}`;
        if (exportSelections.has(owner)) report(node, name, "export");
        if (visibilityChanges.has(owner)) report(node, name, "share");
      },
    };
  },
};
