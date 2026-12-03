export const thinRoutes = {
  meta: {
    type: "suggestion",
    schema: [{ type: "object", properties: { max: { type: "integer" } }, additionalProperties: false }],
    messages: {
      long: "This route file has {{lines}} lines of code (the limit is {{max}}). A route only wires data to a view. Move the logic to a feature module or a server function and keep the route as composition: fetch, then render a view component.",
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
