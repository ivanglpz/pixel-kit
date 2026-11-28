const EFFECT_HOOKS = ["useEffect", "useLayoutEffect", "useInsertionEffect"];

export const effectsInHooks = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      effect:
        "`{{name}}` is only allowed inside a named hook (`use*.ts(x)`, `src/editor/hooks`, `src/editor/bridge`, `src/hooks`). Effects in components hide the external system they sync with and get copied. Move it to a hook named after what it does (`useAutosave`, `useDocumentTitle`) and call that hook (skills react-hooks, component-structure).",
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
              EFFECT_HOOKS.includes(specifier.imported.name),
          )
          .forEach((specifier) =>
            context.report({
              node: specifier,
              messageId: "effect",
              data: { name: specifier.imported.name },
            }),
          );
      },
      MemberExpression(node) {
        if (node.object.type !== "Identifier" || node.object.name !== "React")
          return;
        if (
          node.property.type !== "Identifier" ||
          !EFFECT_HOOKS.includes(node.property.name)
        )
          return;
        context.report({
          node: node.property,
          messageId: "effect",
          data: { name: node.property.name },
        });
      },
    };
  },
};
