const GATE_FUNCTION = "runOrGate";
const MUTATE = "mutate";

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

function setsIsPublic(args) {
  return args.some(
    (arg) =>
      arg.type === "ObjectExpression" &&
      arg.properties.some(
        (property) =>
          property.type === "Property" &&
          !property.shorthand &&
          !property.computed &&
          property.key.type === "Identifier" &&
          property.key.name === "isPublic",
      ),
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
    const projectUpdates = new Set();

    const report = (node, name, action) => {
      if (isGated(context.sourceCode.getAncestors(node))) return;
      context.report({ node, messageId: "ungated", data: { name, action } });
    };

    return {
      VariableDeclarator(node) {
        const hook = hookCallName(node.init);
        if (hook === "useExportSelection" && node.id.type === "Identifier")
          exportSelections.add(node.id.name);
        if (hook === "useUpdateProject" && node.id.type === "Identifier")
          projectUpdates.add(node.id.name);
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
          if (callee.name === "updateProject" && setsIsPublic(node.arguments))
            report(node, "updateProject", "share");
          return;
        }
        if (
          callee.type !== "MemberExpression" ||
          callee.computed ||
          callee.object.type !== "Identifier" ||
          callee.property.type !== "Identifier" ||
          callee.property.name !== MUTATE
        )
          return;
        const owner = callee.object.name;
        if (exportSelections.has(owner))
          report(node, `${owner}.mutate`, "export");
        if (projectUpdates.has(owner) && setsIsPublic(node.arguments))
          report(node, `${owner}.mutate`, "share");
      },
    };
  },
};
