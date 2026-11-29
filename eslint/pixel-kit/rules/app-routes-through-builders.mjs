const APP_ROUTE = /^\/app(?=$|[/?#])/;
const ROUTER_METHODS = ["push", "replace"];

function startsWithAppRoute(node) {
  if (node.type === "Literal") {
    return typeof node.value === "string" && APP_ROUTE.test(node.value);
  }
  if (node.type === "TemplateLiteral") {
    return APP_ROUTE.test(node.quasis[0].value.cooked ?? "");
  }
  return false;
}

function findAppRoutes(node) {
  if (node === null || node === undefined) return [];
  if (startsWithAppRoute(node)) return [node];
  if (node.type === "ConditionalExpression") {
    return [
      ...findAppRoutes(node.consequent),
      ...findAppRoutes(node.alternate),
    ];
  }
  if (node.type === "LogicalExpression") {
    return [...findAppRoutes(node.left), ...findAppRoutes(node.right)];
  }
  if (node.type === "ObjectExpression") {
    return node.properties
      .filter(
        (property) =>
          property.type === "Property" &&
          property.key.type === "Identifier" &&
          property.key.name === "pathname",
      )
      .flatMap((property) => findAppRoutes(property.value));
  }
  return [];
}

function isRouterNavigation(callee) {
  if (
    callee.type !== "MemberExpression" ||
    callee.property.type !== "Identifier" ||
    !ROUTER_METHODS.includes(callee.property.name)
  )
    return false;
  const { object } = callee;
  if (object.type === "Identifier") return object.name === "router";
  return (
    object.type === "MemberExpression" &&
    object.property.type === "Identifier" &&
    object.property.name === "router"
  );
}

export const appRoutesThroughBuilders = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      handWritten:
        "Ruta de la app escrita a mano. Las rutas dependen de la organización y una escrita a mano vuelve a ?org= o a /app/project/create. Arreglo: usa buildHomeHref, buildOrganizationHref o buildNewProjectHref de src/utils/organizationRoutes.ts, o buildProjectHref de src/utils/projectList.ts. Ver: planning/user-organizations/spec.md.",
    },
  },
  create(context) {
    const report = (node) =>
      findAppRoutes(node).forEach((route) =>
        context.report({ node: route, messageId: "handWritten" }),
      );
    return {
      CallExpression(node) {
        if (isRouterNavigation(node.callee)) report(node.arguments[0]);
      },
      NewExpression(node) {
        if (node.callee.type === "Identifier" && node.callee.name === "URL")
          report(node.arguments[0]);
      },
      JSXAttribute(node) {
        if (node.name.type !== "JSXIdentifier" || node.name.name !== "href")
          return;
        if (node.value === null) return;
        if (node.value.type === "Literal") return report(node.value);
        if (node.value.type === "JSXExpressionContainer")
          report(node.value.expression);
      },
    };
  },
};
