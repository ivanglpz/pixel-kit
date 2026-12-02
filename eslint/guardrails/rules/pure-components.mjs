const IMPURE_CALLS = ["Math.random", "Date.now", "performance.now", "crypto.randomUUID", "fetch"];
const BROWSER_GLOBALS = ["window", "document", "localStorage", "sessionStorage", "navigator"];
const COMPONENT_NAME = /^[A-Z]/;

function calleeText(callee) {
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "MemberExpression" && !callee.computed && callee.object.type === "Identifier" && callee.property.type === "Identifier") return `${callee.object.name}.${callee.property.name}`;
  return null;
}

function isFunction(node) {
  return node.type === "FunctionDeclaration" || node.type === "FunctionExpression" || node.type === "ArrowFunctionExpression";
}

function functionName(fn) {
  if (fn.id) return fn.id.name;
  return fn.parent.type === "VariableDeclarator" && fn.parent.id.type === "Identifier" ? fn.parent.id.name : null;
}

export const pureComponents = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      impure: "`{{what}}` runs during render of a component. Render must return the same output for the same props and state, so clocks, randomness, network and browser globals do not belong here. Move it into a hook, an effect inside a hook, or an event handler, or pass the value in as a prop or state.",
    },
  },
  create(context) {
    const inRender = (node) => {
      const owner = context.sourceCode.getAncestors(node).findLast(isFunction);
      const name = owner === undefined ? null : functionName(owner);
      return name !== null && COMPONENT_NAME.test(name);
    };
    const report = (node, what) => inRender(node) && context.report({ node, messageId: "impure", data: { what } });
    return {
      CallExpression(node) {
        const text = calleeText(node.callee);
        if (text !== null && IMPURE_CALLS.includes(text)) report(node, text);
      },
      NewExpression(node) {
        if (node.callee.type === "Identifier" && node.callee.name === "Date" && node.arguments.length === 0) report(node, "new Date()");
      },
      MemberExpression(node) {
        if (node.object.type === "Identifier" && BROWSER_GLOBALS.includes(node.object.name)) report(node, node.object.name);
      },
    };
  },
};
