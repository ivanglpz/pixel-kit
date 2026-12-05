export const rule = {
  meta: { type: "problem", schema: [], messages: { violation: "ContextMenuContent, Item, Separator and Shortcut own their width, row height, text size, icon size and destructive color; a className here makes menus diverge. Fix: delete the className and pick variant=\"destructive\" for deletions; change the look in src/components/ui/context-menu.tsx for every menu at once." } },
  create(context) {
    return {
      "JSXOpeningElement[name.name=/^ContextMenu(Content|Item|Separator|Shortcut)$/] > JSXAttribute[name.name='className']": (node) => context.report({ node, messageId: "violation" }),
    };
  },
};
