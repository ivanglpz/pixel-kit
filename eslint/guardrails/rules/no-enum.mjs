export const noEnum = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      enum: 'An `enum` emits runtime code and breaks tree shaking. Replace it with an `as const` array or object and derive the union: `export const STATUSES = ["idle", "done"] as const; export type Status = (typeof STATUSES)[number];`.',
    },
  },
  create(context) {
    return {
      TSEnumDeclaration: (node) => context.report({ node, messageId: "enum" }),
    };
  },
};
