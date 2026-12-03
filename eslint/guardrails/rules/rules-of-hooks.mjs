const HOOK_NAME = /^use[A-Z0-9]/;
const COMPONENT_NAME = /^[A-Z]/;
const BRANCHES = ["IfStatement", "ConditionalExpression", "LogicalExpression", "SwitchStatement", "TryStatement", "ForStatement", "ForInStatement", "ForOfStatement", "WhileStatement", "DoWhileStatement"];
const WRAPPERS = ["memo", "forwardRef"];

function hookName(callee) {
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "MemberExpression" && callee.object.type === "Identifier" && callee.object.name === "React" && callee.property.type === "Identifier") return callee.property.name;
  return null;
}

function functionName(fn) {
  if (fn.id) return fn.id.name;
  const parent = fn.parent;
  if (parent.type === "VariableDeclarator" && parent.id.type === "Identifier") return parent.id.name;
  if (parent.type === "CallExpression" && parent.callee.type === "Identifier" && WRAPPERS.includes(parent.callee.name)) return "Wrapped";
  return null;
}

function isFunction(node) {
  return node.type === "FunctionDeclaration" || node.type === "FunctionExpression" || node.type === "ArrowFunctionExpression";
}

export const rulesOfHooks = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      conditional: "`{{name}}` is called conditionally or in a loop. Hooks must run in the same order on every render. Move the call to the top level of the component or hook, before any early return, and put the condition inside the hook or in the value it returns.",
      nested: "`{{name}}` is called outside a component or a custom hook. Hooks only work during render of a component (`PascalCase`) or inside another hook (`useName`). Call it from the component and pass the result down, or rename this function `use...` if it is a hook.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const name = hookName(node.callee);
        if (name === null || !HOOK_NAME.test(name)) return;
        const ancestors = context.sourceCode.getAncestors(node).toReversed();
        const owner = ancestors.find(isFunction);
        if (owner === undefined) return;
        const ownerName = functionName(owner);
        const inside = ancestors.slice(0, ancestors.indexOf(owner));
        if (ownerName === null || !(COMPONENT_NAME.test(ownerName) || HOOK_NAME.test(ownerName))) {
          context.report({ node, messageId: "nested", data: { name } });
          return;
        }
        if (inside.some((ancestor) => BRANCHES.includes(ancestor.type))) context.report({ node, messageId: "conditional", data: { name } });
      },
    };
  },
};
