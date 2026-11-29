const ALLOCATING_METHODS = [
  "map",
  "filter",
  "slice",
  "concat",
  "toSorted",
  "toReversed",
  "toSpliced",
  "with",
  "flat",
  "flatMap",
];

const FIX_HINT =
  "Hot files run on every frame, so a short-lived object makes the garbage collector drop frames. Preallocate the buffer or constant at module level (or in a file that is not `.hot.ts`) and reuse it, write into it instead of creating a new one, and replace `map`/`filter`/`slice` with direct reads by index. If the allocation cannot be avoided, move that code out of the `.hot.ts` file or add `// eslint-disable-next-line pixel-kit/no-alloc-in-hot -- <why it is rare or unavoidable>` (rule documented in ARCHITECTURE.md, Renderer).";

export const noAllocInHot = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      alloc:
        "{{what}} allocates memory inside a function of a `.hot.ts` file. " +
        FIX_HINT,
    },
  },
  create(context) {
    const state = { functionDepth: 0 };
    const report = (node, what) =>
      state.functionDepth > 0 &&
      context.report({ node, messageId: "alloc", data: { what } });
    const enterFunction = (node) => {
      if (state.functionDepth > 0) report(node, "A closure");
      state.functionDepth += 1;
    };
    const leaveFunction = () => {
      state.functionDepth -= 1;
    };

    return {
      FunctionDeclaration: enterFunction,
      "FunctionDeclaration:exit": leaveFunction,
      FunctionExpression: enterFunction,
      "FunctionExpression:exit": leaveFunction,
      ArrowFunctionExpression: enterFunction,
      "ArrowFunctionExpression:exit": leaveFunction,
      NewExpression: (node) => report(node, "`new`"),
      ObjectExpression: (node) => report(node, "An object literal"),
      ArrayExpression: (node) => report(node, "An array literal"),
      SpreadElement: (node) => report(node, "A spread"),
      CallExpression(node) {
        const { callee } = node;
        if (
          callee.type !== "MemberExpression" ||
          callee.computed ||
          callee.property.type !== "Identifier"
        )
          return;
        if (ALLOCATING_METHODS.includes(callee.property.name))
          report(callee.property, `\`${callee.property.name}\``);
      },
    };
  },
};
