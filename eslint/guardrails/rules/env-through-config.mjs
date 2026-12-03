function isProcessEnv(node) {
  return (
    node.object.type === "Identifier" &&
    node.object.name === "process" &&
    !node.computed &&
    node.property.type === "Identifier" &&
    node.property.name === "env"
  );
}

export const envThroughConfig = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      env: "`process.env` is read outside a config file. A missing variable then fails late, in the first request that needs it. Read it once in a config module (`src/config.ts`, `src/config/*.ts` or `env.ts`), validate it there and import the typed value.",
    },
  },
  create(context) {
    return {
      MemberExpression(node) {
        if (isProcessEnv(node)) context.report({ node, messageId: "env" });
      },
    };
  },
};
