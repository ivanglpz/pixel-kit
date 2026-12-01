const SEPARATOR = ">";
const STRING_METHODS = [
  "split",
  "includes",
  "indexOf",
  "lastIndexOf",
  "startsWith",
  "endsWith",
  "join",
];

function isSeparator(node) {
  return (
    node !== undefined &&
    node.type === "Literal" &&
    typeof node.value === "string" &&
    node.value === SEPARATOR
  );
}

function hasSeparatorBetweenExpressions(node) {
  return node.quasis.some(
    (quasi, index) =>
      index > 0 &&
      index < node.quasis.length - 1 &&
      quasi.value.cooked === SEPARATOR,
  );
}

export const noRawInstanceId = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      raw: 'Los ids de hijos de instancia (`instanceId>path`) se arman y se leen solo con `src/editor/core/components/address.ts` (`instanceChildId`, `parseNodeAddress`, `joinPath`). Partir o concatenar `">"` a mano rompe cuando cambie el formato y salta la validación del path.',
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = node.callee;
        if (
          callee.type === "MemberExpression" &&
          callee.property.type === "Identifier" &&
          STRING_METHODS.includes(callee.property.name) &&
          isSeparator(node.arguments[0])
        ) {
          context.report({ node, messageId: "raw" });
        }
      },
      BinaryExpression(node) {
        if (
          node.operator === "+" &&
          (isSeparator(node.left) || isSeparator(node.right))
        ) {
          context.report({ node, messageId: "raw" });
        }
      },
      TemplateLiteral(node) {
        if (hasSeparatorBetweenExpressions(node)) {
          context.report({ node, messageId: "raw" });
        }
      },
    };
  },
};
