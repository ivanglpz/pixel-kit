export const noDelete = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      delete:
        "`delete` mutates the object in place. Build a new object without the key: `const { [key]: _removed, ...rest } = value;` or `Object.fromEntries(Object.entries(value).filter(([name]) => name !== key))`.",
    },
  },
  create(context) {
    return {
      "UnaryExpression[operator='delete']": (node) =>
        context.report({ node, messageId: "delete" }),
    };
  },
};
