const KEY_NAME = /_QUERY_KEY$/;

function findProperty(node, name) {
  return node.properties.find(
    (property) =>
      property.type === "Property" &&
      !property.computed &&
      property.key.type === "Identifier" &&
      property.key.name === name,
  );
}

function keyHead(node) {
  if (node.type === "ArrayExpression") {
    const first = node.elements[0];
    return first === undefined || first === null ? null : first;
  }
  return node;
}

function resolveImport(context, identifier) {
  const scope = context.sourceCode.getScope(identifier);
  const reference = scope.references.find(
    (candidate) => candidate.identifier === identifier,
  );
  if (reference === undefined || reference.resolved === null) return null;
  return (
    reference.resolved.defs.find((def) => def.type === "ImportBinding") ?? null
  );
}

function importedKeyName(context, head) {
  if (head.type === "Identifier") {
    const def = resolveImport(context, head);
    if (def === null) return null;
    const original =
      def.node.type === "ImportSpecifier" &&
      def.node.imported.type === "Identifier"
        ? def.node.imported.name
        : head.name;
    return KEY_NAME.test(original) ? original : null;
  }
  if (
    head.type === "MemberExpression" &&
    !head.computed &&
    head.object.type === "Identifier" &&
    head.property.type === "Identifier" &&
    KEY_NAME.test(head.property.name) &&
    resolveImport(context, head.object) !== null
  )
    return head.property.name;
  return null;
}

export const queryThroughOwner = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      foreignQuery:
        "Query de otro dueño declarada de nuevo aquí: `{{key}}` se importa de otro archivo. Dos declaraciones de la misma key divergen en queryFn, staleTime y retry y se pisan en la caché. Arreglo: usa el hook del dueño o extiende su xxxQueryOptions() (TanStack queryOptions) con select, enabled o retry; si este archivo es el dueño, mueve aquí la constante de la key. Ver: skill tanstack-query.",
    },
  },
  create(context) {
    return {
      ObjectExpression(node) {
        const keyProperty = findProperty(node, "queryKey");
        if (keyProperty === undefined) return;
        if (findProperty(node, "queryFn") === undefined) return;
        const head = keyHead(keyProperty.value);
        if (head === null) return;
        const key = importedKeyName(context, head);
        if (key === null) return;
        context.report({
          node: head,
          messageId: "foreignQuery",
          data: { key },
        });
      },
    };
  },
};
