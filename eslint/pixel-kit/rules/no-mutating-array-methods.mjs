const MUTATING_METHODS = [
  "push",
  "pop",
  "shift",
  "unshift",
  "splice",
  "sort",
  "reverse",
  "fill",
  "copyWithin",
];
const COPYING_METHODS = [
  "slice",
  "map",
  "filter",
  "concat",
  "flat",
  "flatMap",
  "toSorted",
  "toReversed",
  "with",
  "toSpliced",
];
const ARRAY_SYMBOL_NAMES = ["Array", "ReadonlyArray"];

function isArrayType(type) {
  if (type.isUnion()) return type.types.every(isArrayType);
  return ARRAY_SYMBOL_NAMES.includes(type.getSymbol()?.getName() ?? "");
}

function isFreshCopy(node) {
  if (node.type === "ArrayExpression") return true;
  if (node.type !== "CallExpression") return false;
  if (
    node.callee.type !== "MemberExpression" ||
    node.callee.property.type !== "Identifier"
  )
    return false;
  const isArrayFrom =
    node.callee.object.type === "Identifier" &&
    node.callee.object.name === "Array" &&
    node.callee.property.name === "from";
  return isArrayFrom || COPYING_METHODS.includes(node.callee.property.name);
}

export const noMutatingArrayMethods = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      mutating:
        "`{{method}}` mutates the array in place, so React, the Compiler and the query cache see the same reference and render stale data. Use `toSorted`/`toReversed`/`with`, spread (`[...items, item]`), `filter`/`map`, or `reduce` to build a new value (skill functional-react). `[...items].sort()` on a fresh copy is fine. A local scratch buffer inside the renderer or core that never escapes may use `// eslint-disable-next-line pixel-kit/no-mutating-array-methods -- <why it is local>`.",
    },
  },
  create(context) {
    const services = context.sourceCode.parserServices;
    if (!services?.program) return {};
    const checker = services.program.getTypeChecker();

    return {
      CallExpression(node) {
        const { callee } = node;
        if (
          callee.type !== "MemberExpression" ||
          callee.computed ||
          callee.property.type !== "Identifier"
        )
          return;
        if (!MUTATING_METHODS.includes(callee.property.name)) return;
        if (isFreshCopy(callee.object)) return;
        const type = checker.getApparentType(
          checker.getTypeAtLocation(
            services.esTreeNodeToTSNodeMap.get(callee.object),
          ),
        );
        if (!isArrayType(type)) return;
        context.report({
          node: callee.property,
          messageId: "mutating",
          data: { method: callee.property.name },
        });
      },
    };
  },
};
