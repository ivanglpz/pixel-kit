const EQUALITY_OPERATORS = ["===", "!==", "==", "!="];
const QUERY_METHODS = [
  "find",
  "findOne",
  "exists",
  "countDocuments",
  "updateOne",
  "updateMany",
  "deleteOne",
  "deleteMany",
  "findOneAndUpdate",
  "findOneAndDelete",
];
const WRAPPER_TYPES = [
  "ChainExpression",
  "TSAsExpression",
  "TSNonNullExpression",
  "TSSatisfiesExpression",
];

function unwrap(node) {
  if (WRAPPER_TYPES.includes(node.type)) return unwrap(node.expression);
  return node;
}

function isRoleAccess(node) {
  const target = unwrap(node);
  if (target.type === "Identifier") return target.name === "role";
  return (
    target.type === "MemberExpression" &&
    !target.computed &&
    target.property.type === "Identifier" &&
    target.property.name === "role"
  );
}

function isStringLiteral(node) {
  const target = unwrap(node);
  if (target.type === "Literal") return typeof target.value === "string";
  return target.type === "TemplateLiteral" && target.expressions.length === 0;
}

function readKeyName(property) {
  if (property.computed) return null;
  if (property.key.type === "Identifier") return property.key.name;
  if (property.key.type === "Literal" && typeof property.key.value === "string")
    return property.key.value;
  return null;
}

function isRoleKey(property) {
  const name = readKeyName(property);
  return name !== null && (name === "role" || name.endsWith(".role"));
}

function hasOperatorKeys(node) {
  const target = unwrap(node);
  return (
    target.type === "ObjectExpression" &&
    target.properties.some((property) => {
      if (property.type !== "Property") return false;
      const name = readKeyName(property);
      return name !== null && name.startsWith("$");
    })
  );
}

function isQueryCall(node, argument) {
  if (node.type !== "CallExpression" || node.arguments[0] !== argument)
    return false;
  const callee = unwrap(node.callee);
  return (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.property.type === "Identifier" &&
    QUERY_METHODS.includes(callee.property.name)
  );
}

function isInsideQuery(node) {
  const parent = node.parent;
  if (parent === null || parent === undefined) return false;
  if (parent.type === "Property") {
    if (readKeyName(parent) === "$elemMatch") return true;
    return isInsideQuery(parent);
  }
  if (parent.type === "ObjectExpression" || parent.type === "ArrayExpression")
    return isInsideQuery(parent);
  return isQueryCall(parent, node);
}

export const roleChecksThroughPermissions = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      handWritten:
        "Rol comparado a mano. Las reglas de rol viven en un solo lugar y una copia se desincroniza al cambiar los roles. Arreglo: usa canManageProjects, canManageMembers, decideRoleChange o decideMemberRemoval de src/domain/organization-permissions.ts, y findMembership en el servidor. Ver: planning/user-organizations/spec.md.",
    },
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: "handWritten" });
    return {
      BinaryExpression(node) {
        if (!EQUALITY_OPERATORS.includes(node.operator)) return;
        const comparesRole =
          (isRoleAccess(node.left) && isStringLiteral(node.right)) ||
          (isRoleAccess(node.right) && isStringLiteral(node.left));
        if (comparesRole) report(node);
      },
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (
          callee.type === "MemberExpression" &&
          !callee.computed &&
          callee.property.type === "Identifier" &&
          callee.property.name === "includes" &&
          node.arguments.length > 0 &&
          isRoleAccess(node.arguments[0])
        )
          report(node);
      },
      Property(node) {
        if (!isRoleKey(node)) return;
        if (hasOperatorKeys(node.value)) return report(node);
        if (isStringLiteral(node.value) && isInsideQuery(node.parent))
          report(node);
      },
    };
  },
};
