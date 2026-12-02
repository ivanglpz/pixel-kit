const STATE_HOOKS = ["useState", "useReducer"];
const MUTATING = ["push", "pop", "shift", "unshift", "splice", "sort", "reverse", "fill", "copyWithin", "set", "add", "delete", "clear"];

function stateNames(program) {
  const names = new Set();
  const visit = (node) => {
    if (node === null || typeof node !== "object") return;
    if (
      node.type === "VariableDeclarator" &&
      node.id.type === "ArrayPattern" &&
      node.id.elements[0]?.type === "Identifier" &&
      node.init?.type === "CallExpression" &&
      node.init.callee.type === "Identifier" &&
      STATE_HOOKS.includes(node.init.callee.name)
    ) {
      names.add(node.id.elements[0].name);
    }
    Object.entries(node)
      .filter(([key]) => key !== "parent")
      .forEach(([, child]) => (Array.isArray(child) ? child.forEach(visit) : visit(child)));
  };
  visit(program);
  return names;
}

function rootName(node) {
  if (node.type === "Identifier") return node.name;
  return node.type === "MemberExpression" ? rootName(node.object) : null;
}

export const noStateMutation = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      mutation: "`{{name}}` is React state and is mutated in place. React compares state by reference, so the component does not re-render and memoization breaks. Build a new value and pass it to the setter: `setItems([...items, item])`, `setUser({ ...user, name })`.",
    },
  },
  create(context) {
    const names = new Set();
    const report = (node, name) => names.has(name) && context.report({ node, messageId: "mutation", data: { name } });
    return {
      Program(node) {
        stateNames(node).forEach((name) => names.add(name));
      },
      CallExpression(node) {
        const { callee } = node;
        if (callee.type !== "MemberExpression" || callee.computed || callee.property.type !== "Identifier") return;
        if (MUTATING.includes(callee.property.name)) report(node, rootName(callee.object));
      },
      AssignmentExpression(node) {
        if (node.left.type === "MemberExpression") report(node, rootName(node.left));
      },
      UpdateExpression(node) {
        if (node.argument.type === "MemberExpression") report(node, rootName(node.argument));
      },
      UnaryExpression(node) {
        if (node.operator === "delete" && node.argument.type === "MemberExpression") report(node, rootName(node.argument));
      },
    };
  },
};
