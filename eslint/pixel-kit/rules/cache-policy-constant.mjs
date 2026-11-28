const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*$/;
const POLICY_KEYS = ["staleTime", "gcTime"];

export const cachePolicyConstant = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      inline:
        "`{{name}}` takes a named constant (`USER_STALE_TIME_MS`, `NEVER_STALE_TIME`), not a literal: the cache policy lives in `src/editor/constants/cache.ts` or next to the hook's query key, so it is read and changed in one place (skill tanstack-query).",
    },
  },
  create(context) {
    return {
      Property(node) {
        if (
          node.key.type !== "Identifier" ||
          !POLICY_KEYS.includes(node.key.name)
        )
          return;
        if (node.parent.type !== "ObjectExpression") return;
        if (
          node.value.type === "Identifier" &&
          CONSTANT_NAME.test(node.value.name)
        )
          return;
        context.report({
          node: node.value,
          messageId: "inline",
          data: { name: node.key.name },
        });
      },
    };
  },
};
