const UPDATE_OPERATORS = [
  "$set",
  "$setOnInsert",
  "$unset",
  "$pull",
  "$pullAll",
  "$push",
  "$addToSet",
  "$pop",
  "$rename",
];
const UPDATE_METHODS = [
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "findByIdAndUpdate",
  "replaceOne",
  "findOneAndReplace",
];
const CREATE_METHODS = ["create", "insertMany", "insertOne"];
const DELETE_METHODS = [
  "deleteOne",
  "deleteMany",
  "findByIdAndDelete",
  "findOneAndDelete",
  "bulkWrite",
];
const USER_MODEL = "UserSchema";
const PASSWORD_FIELDS = ["password", "passwordUpdatedAt"];
const IDENTITY_FIELD = "oauthAccounts";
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

function readKeyName(property) {
  if (property.type !== "Property" || property.computed) return null;
  if (property.key.type === "Identifier") return property.key.name;
  if (property.key.type === "Literal" && typeof property.key.value === "string")
    return property.key.value;
  return null;
}

function rootField(path) {
  return path.split(".")[0];
}

function classifyField(path) {
  const root = rootField(path);
  if (PASSWORD_FIELDS.includes(root)) return "password";
  if (root === IDENTITY_FIELD) return "identity";
  return null;
}

function readMethodName(callee) {
  const target = unwrap(callee);
  if (
    target.type !== "MemberExpression" ||
    target.computed ||
    target.property.type !== "Identifier"
  )
    return null;
  return target.property.name;
}

function readMethodTarget(callee) {
  const target = unwrap(callee);
  if (target.type !== "MemberExpression") return null;
  const object = unwrap(target.object);
  return object.type === "Identifier" ? object.name : null;
}

function isNullLiteral(node) {
  const target = unwrap(node);
  return target.type === "Literal" && target.value === null;
}

function objectProperties(node) {
  const target = unwrap(node);
  return target.type === "ObjectExpression" ? target.properties : [];
}

function documentsOf(node) {
  const target = unwrap(node);
  if (target.type === "ArrayExpression")
    return target.elements.filter((element) => element !== null);
  return [target];
}

export const oauthAccountsSingleWriter = {
  meta: {
    type: "problem",
    schema: [
      {
        type: "object",
        properties: {
          identityOwners: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      outsideOwner:
        "Escritura de identidades o de contraseña fuera de su dueño. Las identidades solo cambian con filtros atómicos (último proveedor, identidad única) y la contraseña es un dato de usuario que no se modifica ni se borra. Arreglo: usa create, linkOAuthAccount, fillOAuthAccountEmail o unlinkOAuthAccountUnlessLast del UsersRepository (getDatabase().users), implementados en src/db/adapters/mongo/users.ts; no escribas password. Ver: planning/account-linking/spec.md.",
      userDeletion:
        "Borrado de usuarios. Pixel-kit nunca borra cuentas ni sus datos (decisión D). Arreglo: deja el documento intacto. Ver: planning/account-linking/spec.md.",
    },
  },
  create(context) {
    const owners = context.options[0]?.identityOwners ?? [];
    const filename = context.filename.replaceAll("\\", "/");
    const isIdentityOwner = owners.some((owner) => filename.endsWith(owner));

    const isForbidden = (path) => {
      const kind = classifyField(path);
      if (kind === "password") return true;
      return kind === "identity" && !isIdentityOwner;
    };

    const reportFields = (properties) => {
      properties.forEach((property) => {
        const name = readKeyName(property);
        if (name !== null && isForbidden(name))
          context.report({ node: property, messageId: "outsideOwner" });
      });
    };

    const reportCreatedFields = (properties) => {
      properties.forEach((property) => {
        const name = readKeyName(property);
        if (name === null || !isForbidden(name)) return;
        const isEmptyPassword =
          classifyField(name) === "password" && isNullLiteral(property.value);
        if (!isEmptyPassword)
          context.report({ node: property, messageId: "outsideOwner" });
      });
    };

    const checkUpdate = (node) => {
      objectProperties(node).forEach((property) => {
        const name = readKeyName(property);
        if (name === null) return;
        if (UPDATE_OPERATORS.includes(name)) {
          reportFields(objectProperties(property.value));
          return;
        }
        if (!name.startsWith("$") && isForbidden(name))
          context.report({ node: property, messageId: "outsideOwner" });
      });
    };

    return {
      Property(node) {
        const name = readKeyName(node);
        if (name === null || !UPDATE_OPERATORS.includes(name)) return;
        const parent = node.parent;
        const grandParent = parent?.parent;
        const isUpdateArgument =
          grandParent?.type === "CallExpression" &&
          UPDATE_METHODS.includes(readMethodName(grandParent.callee) ?? "");
        if (isUpdateArgument) return;
        reportFields(objectProperties(node.value));
      },
      CallExpression(node) {
        const method = readMethodName(node.callee);
        if (method === null) return;
        if (
          DELETE_METHODS.includes(method) &&
          readMethodTarget(node.callee) === USER_MODEL
        ) {
          context.report({ node, messageId: "userDeletion" });
          return;
        }
        if (UPDATE_METHODS.includes(method) && node.arguments.length > 1) {
          checkUpdate(node.arguments[1]);
          return;
        }
        if (CREATE_METHODS.includes(method) && node.arguments.length > 0) {
          documentsOf(node.arguments[0]).forEach((document) =>
            reportCreatedFields(objectProperties(document)),
          );
        }
      },
      AssignmentExpression(node) {
        const left = unwrap(node.left);
        if (left.type !== "MemberExpression") return;
        const name =
          !left.computed && left.property.type === "Identifier"
            ? left.property.name
            : left.property.type === "Literal" &&
                typeof left.property.value === "string"
              ? left.property.value
              : null;
        if (name !== null && isForbidden(name))
          context.report({ node, messageId: "outsideOwner" });
      },
    };
  },
};
