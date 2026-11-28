const TIMERS = ["setTimeout", "setInterval"];
const GLOBAL_OBJECTS = ["window", "globalThis", "self"];

export const restrictTimers = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      timer:
        "`{{name}}` is only allowed in hooks, `src/editor/bridge`, `src/editor/renderer` and `src/editor/core`: a timer outside them has no cleanup and fires after its screen is gone. Move it into a hook that clears it on unmount (`useDebouncedValue`, `useAutosave`) and call the hook (rule .claude/rules/errors.md, skill react-hooks).",
    },
  },
  create(context) {
    const report = (node, name) =>
      context.report({ node, messageId: "timer", data: { name } });
    return {
      CallExpression(node) {
        const { callee } = node;
        if (callee.type === "Identifier" && TIMERS.includes(callee.name))
          report(callee, callee.name);
        if (callee.type !== "MemberExpression" || callee.computed) return;
        if (
          callee.object.type !== "Identifier" ||
          !GLOBAL_OBJECTS.includes(callee.object.name)
        )
          return;
        if (
          callee.property.type === "Identifier" &&
          TIMERS.includes(callee.property.name)
        )
          report(callee.property, callee.property.name);
      },
    };
  },
};
