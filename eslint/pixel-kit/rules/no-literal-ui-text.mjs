const WORD = /\p{L}{2,}/u;
const UI_ATTRIBUTES = new Set([
  "placeholder",
  "title",
  "aria-label",
  "aria-description",
  "alt",
  "label",
  "pendingLabel",
  "description",
]);
const UI_PROPERTIES = new Set([
  "label",
  "title",
  "description",
  "placeholder",
  "message",
  "caption",
  "tooltip",
]);
const TOAST_CALLEE = "toast";
const HARDCODED_LOCALE = /^[a-z]{2}-[A-Z]{2}$/;

function hasWords(text, allow) {
  const trimmed = text.trim();
  return WORD.test(trimmed) && !allow.has(trimmed);
}

function staticText(node) {
  if (node === null || node === undefined) return null;
  if (node.type === "Literal" && typeof node.value === "string")
    return node.value;
  if (node.type === "TemplateLiteral")
    return node.quasis.map((quasi) => quasi.value.cooked ?? "").join(" ");
  if (node.type === "JSXExpressionContainer")
    return staticText(node.expression);
  return null;
}

function attributeName(attribute) {
  if (attribute.name.type === "JSXIdentifier") return attribute.name.name;
  return null;
}

function isToastCall(callee) {
  if (callee.type === "Identifier") return callee.name === TOAST_CALLEE;
  return (
    callee.type === "MemberExpression" &&
    callee.object.type === "Identifier" &&
    callee.object.name === TOAST_CALLEE
  );
}

function propertyName(property) {
  if (property.computed) return null;
  if (property.key.type === "Identifier") return property.key.name;
  if (property.key.type === "Literal") return String(property.key.value);
  return null;
}

export const noLiteralUiText = {
  meta: {
    type: "problem",
    schema: [
      {
        type: "object",
        properties: {
          allow: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      literal:
        "Texto visible escrito a mano: no cambia con el idioma. Arreglo: agrega la clave en src/i18n/messages/en.ts y es.ts y muéstrala con t() de useTranslations (next-intl). Marcas, nombres y datos de ejemplo van en una constante fuera del JSX.",
      locale:
        "Locale fijo en el código: fechas y números salen en ese idioma aunque la app esté en otro. Arreglo: usa useFormatter() de next-intl o el locale de useLocale().",
    },
  },
  create(context) {
    const allow = new Set(context.options[0]?.allow ?? []);
    const reportText = (node, text) => {
      if (text !== null && hasWords(text, allow))
        context.report({ node, messageId: "literal" });
    };

    return {
      JSXText: (node) => reportText(node, node.value),
      JSXAttribute: (node) => {
        const name = attributeName(node);
        if (name === null || !UI_ATTRIBUTES.has(name)) return;
        reportText(node, staticText(node.value));
      },
      Property: (node) => {
        const name = propertyName(node);
        if (name === null || !UI_PROPERTIES.has(name)) return;
        reportText(node.value, staticText(node.value));
      },
      CallExpression: (node) => {
        if (!isToastCall(node.callee)) return;
        reportText(node.arguments[0], staticText(node.arguments[0]));
      },
      Literal: (node) => {
        if (typeof node.value === "string" && HARDCODED_LOCALE.test(node.value))
          context.report({ node, messageId: "locale" });
      },
    };
  },
};
