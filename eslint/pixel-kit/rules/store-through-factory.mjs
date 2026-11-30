const HOOK_NAME = "useSyncExternalStore";

export const storeThroughFactory = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      handRolledStore:
        "Store armado a mano con useSyncExternalStore. Cada copia repite listeners, caché por raw y manejo de errores de localStorage, y se desalinean. Arreglo: arma el store con createListeners (src/lib/store.ts) o createLocalStorageCell (src/lib/local-storage-cell.ts) y léelo con useStore (src/hooks/useStore.ts). Ver: planning/internal-structure/spec.md §4.",
    },
  },
  create(context) {
    const report = (node) =>
      context.report({ node, messageId: "handRolledStore" });
    return {
      ImportSpecifier: (node) => {
        if (
          node.parent.source.value === "react" &&
          node.imported.type === "Identifier" &&
          node.imported.name === HOOK_NAME
        )
          report(node);
      },
      MemberExpression: (node) => {
        if (
          !node.computed &&
          node.property.type === "Identifier" &&
          node.property.name === HOOK_NAME
        )
          report(node);
      },
    };
  },
};
