const KEY_NAME = /_QUERY_KEY$/;
const CACHE_READERS = ["getQueryData", "setQueryData", "getQueryState"];

function isKeyConstant(node) {
  return node.type === "Identifier" && KEY_NAME.test(node.name);
}

function isValidQueryKey(node) {
  if (isKeyConstant(node)) return true;
  return (
    node.type === "ArrayExpression" &&
    node.elements.length > 0 &&
    node.elements[0] !== null &&
    isKeyConstant(node.elements[0])
  );
}

export const queryKeyConstant = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      literal:
        "A query key starts with a `<NAME>_QUERY_KEY` constant exported from the hook that owns the query, followed by every id the data depends on (`[PROJECT_QUERY_KEY, projectId]`). A string or a hand-written array in the call site drifts from the hook and breaks invalidation (skill tanstack-query).",
    },
  },
  create(context) {
    const check = (node) =>
      !isValidQueryKey(node) && context.report({ node, messageId: "literal" });
    return {
      Property(node) {
        if (
          node.key.type === "Identifier" &&
          node.key.name === "queryKey" &&
          node.parent.type === "ObjectExpression"
        )
          check(node.value);
      },
      CallExpression(node) {
        const { callee } = node;
        if (
          callee.type !== "MemberExpression" ||
          callee.property.type !== "Identifier"
        )
          return;
        if (
          CACHE_READERS.includes(callee.property.name) &&
          node.arguments.length > 0
        )
          check(node.arguments[0]);
      },
    };
  },
};
