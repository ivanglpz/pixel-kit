export const noDefaultExport = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      defaultExport:
        "`export default` is only for route files in `src/pages` and root config files. Elsewhere use a named export (`export function ProjectCard() {}`) so imports are greppable and renames are safe (rule .claude/rules/code-style.md).",
    },
  },
  create(context) {
    return {
      ExportDefaultDeclaration: (node) =>
        context.report({ node, messageId: "defaultExport" }),
      ExportSpecifier(node) {
        if (node.exported.name === "default")
          context.report({ node, messageId: "defaultExport" });
      },
    };
  },
};
