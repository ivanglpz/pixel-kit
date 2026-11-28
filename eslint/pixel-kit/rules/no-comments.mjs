const ESLINT_DIRECTIVE =
  /^\s*eslint-(disable|disable-next-line|disable-line|enable)\b/;
const REFERENCE_DIRECTIVE = /^\/\s*<reference\s/;
const TS_EXPECT_ERROR_WITH_REASON = /^\s*@ts-expect-error\s+\S.{2,}/;

function isAllowedComment(comment) {
  if (comment.type === "Shebang") return true;
  if (ESLINT_DIRECTIVE.test(comment.value)) return true;
  if (comment.type === "Line" && REFERENCE_DIRECTIVE.test(comment.value))
    return true;
  return TS_EXPECT_ERROR_WITH_REASON.test(comment.value);
}

export const noComments = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      forbidden:
        "Comments are forbidden: a comment means the name is wrong or the code is doing too much. Rename the variable or function until it says the same thing, or extract a named function (skill component-structure, rule .claude/rules/naming.md). Only eslint directives with `-- reason`, `/// <reference` and `@ts-expect-error <reason>` are allowed.",
    },
  },
  create(context) {
    return {
      Program() {
        context.sourceCode
          .getAllComments()
          .filter((comment) => !isAllowedComment(comment))
          .forEach((comment) =>
            context.report({ loc: comment.loc, messageId: "forbidden" }),
          );
      },
    };
  },
};
