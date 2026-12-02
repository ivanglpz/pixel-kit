export const thinApiRoutes = {
  meta: {
    type: "suggestion",
    schema: [{ type: "object", properties: { max: { type: "integer" } }, additionalProperties: false }],
    messages: {
      long: "This route handler has {{lines}} lines of code (the limit is {{max}}). A handler parses the request, calls a service and returns the response. Move the logic to a service module.",
    },
  },
  create(context) {
    const max = context.options[0]?.max ?? 60;
    return {
      "Program:exit": (program) => {
        const lines = context.sourceCode.lines.filter((line) => line.trim() !== "").length;
        if (lines > max) context.report({ node: program, messageId: "long", data: { lines: String(lines), max: String(max) } });
      },
    };
  },
};
