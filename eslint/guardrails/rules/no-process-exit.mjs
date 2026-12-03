export const noProcessExit = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      exit: "`process.exit` is called outside the entry point. It skips cleanup and makes this function impossible to test. Return a Result or throw to the entry point (cli, main, server) and exit there once.",
    },
  },
  create(context) {
    return {
      "CallExpression[callee.type='MemberExpression'][callee.object.name='process'][callee.property.name='exit']": (node) =>
        context.report({ node, messageId: "exit" }),
    };
  },
};
