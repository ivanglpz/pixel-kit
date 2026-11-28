const MEMO_APIS = ["useMemo", "useCallback", "memo"];

export const noManualMemoization = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      memo: "`{{name}}` is redundant: the React Compiler is on (`reactCompiler` in next.config.ts) and memoizes handlers and values by itself; manual wrappers only hide rule violations the Compiler lint would report. Write the plain function or value (skill react-hooks, `react_compiler` in .claude/project.md).",
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (node.source.value !== "react") return;
        node.specifiers
          .filter(
            (specifier) =>
              specifier.type === "ImportSpecifier" &&
              MEMO_APIS.includes(specifier.imported.name),
          )
          .forEach((specifier) =>
            context.report({
              node: specifier,
              messageId: "memo",
              data: { name: specifier.imported.name },
            }),
          );
      },
      MemberExpression(node) {
        if (node.object.type !== "Identifier" || node.object.name !== "React")
          return;
        if (
          node.property.type !== "Identifier" ||
          !MEMO_APIS.includes(node.property.name)
        )
          return;
        context.report({
          node: node.property,
          messageId: "memo",
          data: { name: node.property.name },
        });
      },
    };
  },
};
