const ALLOWED_OBJECTS = ["exports"];

function isAllowedTarget(target) {
  if (target.type !== "MemberExpression") return true;
  if (!target.computed && target.property.name === "current") return true;
  if (target.object.type !== "Identifier") return false;
  if (ALLOWED_OBJECTS.includes(target.object.name)) return true;
  return target.object.name === "module" && target.property.name === "exports";
}

export const noMemberAssignment = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      assign:
        "Assigning to a property mutates state, props, arguments or a shared object. Return a new value instead: `{ ...value, field: next }` or `value.with(index, next)`. Only `ref.current` and `module.exports` may be assigned.",
    },
  },
  create(context) {
    const check = (node, target) =>
      !isAllowedTarget(target) && context.report({ node, messageId: "assign" });
    return {
      AssignmentExpression: (node) => check(node, node.left),
      UpdateExpression: (node) => check(node, node.argument),
    };
  },
};
