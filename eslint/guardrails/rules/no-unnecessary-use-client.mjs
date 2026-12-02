const BROWSER_GLOBALS = ["window", "document", "localStorage", "sessionStorage", "navigator", "location"];
const HOOK_NAME = /^use[A-Z0-9]/;
const HANDLER_PROP = /^on[A-Z]/;

function directive(program) {
  return program.body.find((statement) => statement.type === "ExpressionStatement" && statement.directive === "use client");
}

export const noUnnecessaryUseClient = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: {
      unnecessary: "This file is marked 'use client' but uses no hooks, event handlers or browser APIs. The directive ships this file and its imports to the browser. Delete it, or move the interactive part into a small client component.",
    },
  },
  create(context) {
    const uses = { client: false };
    const markClient = () => {
      uses.client = true;
    };
    return {
      CallExpression(node) {
        if (node.callee.type === "Identifier" && HOOK_NAME.test(node.callee.name)) markClient();
        if (node.callee.type === "MemberExpression" && node.callee.property.type === "Identifier" && HOOK_NAME.test(node.callee.property.name)) markClient();
      },
      JSXAttribute(node) {
        if (node.name.type === "JSXIdentifier" && HANDLER_PROP.test(node.name.name)) markClient();
      },
      Identifier(node) {
        if (BROWSER_GLOBALS.includes(node.name) && node.parent.type !== "Property" && node.parent.type !== "MemberExpression") markClient();
        if (BROWSER_GLOBALS.includes(node.name) && node.parent.type === "MemberExpression" && node.parent.object === node) markClient();
      },
      "Program:exit": (program) => {
        const found = directive(program);
        if (found !== undefined && !uses.client) context.report({ node: found, messageId: "unnecessary" });
      },
    };
  },
};
