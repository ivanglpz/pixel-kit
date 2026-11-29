const ICON_SET_SOURCE = /^@iconify-json\/|(^|\/)data\/[^/]+\.json$/;

export const lazyIconSets = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      staticIconSet:
        'Static import or re-export of an icon set. It puts megabytes into the editor bundle. Fix: load it with () => import("@iconify-json/<set>/icons.json") in catalogs.ts. See: planning/icon-catalogs/spec.md',
    },
  },
  create(context) {
    const check = (node, kind) => {
      if (node.source === null || kind === "type") return;
      if (ICON_SET_SOURCE.test(String(node.source.value)))
        context.report({ node, messageId: "staticIconSet" });
    };
    return {
      ImportDeclaration: (node) => check(node, node.importKind),
      ExportNamedDeclaration: (node) => check(node, node.exportKind),
      ExportAllDeclaration: (node) => check(node, node.exportKind),
    };
  },
};
