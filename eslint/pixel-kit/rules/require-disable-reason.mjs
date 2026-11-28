const DISABLE_DIRECTIVE = /^\s*eslint-disable(-next-line|-line)?\b/;
const REASON = /\s--\s+\S/;

export const requireDisableReason = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      missing:
        "An eslint-disable needs a reason: write `eslint-disable-next-line <rule> -- <why the rule can't be satisfied here>`. If the reason is only convenience, fix the code instead (rule .claude/rules/code-style.md).",
    },
  },
  create(context) {
    return {
      Program() {
        context.sourceCode
          .getAllComments()
          .filter(
            (comment) =>
              DISABLE_DIRECTIVE.test(comment.value) &&
              !REASON.test(comment.value),
          )
          .forEach((comment) =>
            context.report({ loc: comment.loc, messageId: "missing" }),
          );
      },
    };
  },
};
