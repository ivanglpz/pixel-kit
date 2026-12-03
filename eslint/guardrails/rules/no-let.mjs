export const noLet = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      let: "`let` invites reassignment. Build the value with an expression (`map`, `filter`, `reduce`, `Object.fromEntries`) or a small function with early returns, and bind it with `const`.",
    },
  },
  create(context) {
    return {
      "VariableDeclaration[kind='let']": (node) => context.report({ node, messageId: "let" }),
    };
  },
};
