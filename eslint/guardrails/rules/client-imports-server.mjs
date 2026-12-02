const SERVER_ONLY = /^(server-only|next\/headers|node:.+|fs|fs\/promises|path|child_process|crypto|os)$|\/server(\/|$)/;

function isClientFile(program) {
  return program.body.some((statement) => statement.type === "ExpressionStatement" && statement.directive === "use client");
}

export const clientImportsServer = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      server: "A 'use client' file imports `{{source}}`, which only exists on the server. It breaks the build or leaks server code to the browser. Fetch the data in a server component and pass it as props, or call a server action or route handler from the client.",
    },
  },
  create(context) {
    const state = { client: false };
    return {
      Program(program) {
        state.client = isClientFile(program);
      },
      ImportDeclaration(node) {
        if (state.client && SERVER_ONLY.test(String(node.source.value))) context.report({ node, messageId: "server", data: { source: String(node.source.value) } });
      },
    };
  },
};
