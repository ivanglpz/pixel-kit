const SHARE_PREFIX = /^\/(o|project)(\/|$)/;

export const rule = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      violation:
        "URL de compartir escrita a mano. Los slugs cambian y la URL canonica sale de un solo lugar. Arreglo: usa organizationSharePath, projectSharePathOf o toProjectShareLink de src/domain/share-paths.ts, o buildPublicGalleryHref y buildProjectShareUrl de src/config/routes.ts. Ver: planning/share-friendly-urls/spec.md.",
    },
  },
  create(context) {
    return {
      "Literal[value=/^\\/(o|project)(\\/|$)/]": (node) =>
        context.report({ node, messageId: "violation" }),
      TemplateLiteral: (node) => {
        const [first] = node.quasis;
        if (first !== undefined && SHARE_PREFIX.test(first.value.raw)) {
          context.report({ node, messageId: "violation" });
        }
      },
    };
  },
};
