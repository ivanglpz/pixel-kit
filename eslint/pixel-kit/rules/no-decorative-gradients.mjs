const CSS_GRADIENT = /(?:repeating-)?(?:radial|linear|conic)-gradient\(/;
const GRADIENT_UTILITY =
  /^(?:bg-(?:radial|linear|conic|gradient)(?:-|$|\[)|(?:from|via|to)-[a-z[(])/;
const GLOW_UTILITY = /^blur-(?:xl|2xl|3xl|\[)/;

const utilityOf = (token) => {
  let depth = 0;
  let lastColon = -1;
  for (let index = 0; index < token.length; index += 1) {
    const char = token[index];
    if (char === "[" || char === "(") depth += 1;
    else if (char === "]" || char === ")") depth -= 1;
    else if (char === ":" && depth === 0) lastColon = index;
  }
  return token.slice(lastColon + 1).replace(/^!?-?/, "");
};

const findProblem = (text) => {
  if (CSS_GRADIENT.test(text)) return "gradient";
  for (const token of text.split(/\s+/)) {
    const utility = utilityOf(token);
    if (GRADIENT_UTILITY.test(utility)) return "gradient";
    if (GLOW_UTILITY.test(utility)) return "glow";
  }
  return null;
};

export const noDecorativeGradients = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      gradient:
        "Decorative gradient on the landing or a button. Radial blobs, gradient fills and gradient text read as a template and hurt trust. Fix: use a flat token from src/styles/globals.css (bg-card, bg-muted, bg-brand-soft, text-brand) and build hierarchy with type and spacing. A real exception needs `eslint-disable-next-line pixel-kit/no-decorative-gradients -- reason`.",
      glow: "Blurred glow (blur-xl or more) on the landing or a button. Soft colored blobs read as a template. Fix: remove the blob; use a flat surface (bg-muted/40, border-border) or a solid shape. A real exception needs `eslint-disable-next-line pixel-kit/no-decorative-gradients -- reason`.",
    },
  },
  create(context) {
    const check = (node, text) => {
      const problem = findProblem(text);
      if (problem !== null) context.report({ node, messageId: problem });
    };
    return {
      Literal: (node) => {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement: (node) => check(node, node.value.cooked ?? ""),
    };
  },
};
