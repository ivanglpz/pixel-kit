const SERVICE_VARIABLE =
  /^(MONGO_URI|DATABASE_.+|SQLITE_PATH|STORAGE_PROVIDER|LOCAL_STORAGE_DIR|CLOUDINARY_.+|S3_.+|BLOB_READ_WRITE_TOKEN|NEXT_PUBLIC_ANALYTICS_PROVIDER|NEXT_PUBLIC_POSTHOG_.+|NEXT_PUBLIC_PLAUSIBLE_.+|NEXT_PUBLIC_UMAMI_.+|NEXT_PUBLIC_GOOGLE_ANALYTIS|GA4_.+|GOOGLE_CLIENT_.+|GITHUB_CLIENT_.+)$/;

function isProcessEnv(node) {
  return (
    node.type === "MemberExpression" &&
    !node.computed &&
    node.object.type === "Identifier" &&
    node.object.name === "process" &&
    node.property.type === "Identifier" &&
    node.property.name === "env"
  );
}

function readVariableName(member) {
  if (!member.computed && member.property.type === "Identifier") {
    return member.property.name;
  }
  if (
    member.computed &&
    member.property.type === "Literal" &&
    typeof member.property.value === "string"
  ) {
    return member.property.value;
  }
  return null;
}

const SERVICE_ENV_TYPE = "ServiceEnv";

function readPatternKeyName(property) {
  if (property.type !== "Property") return null;
  if (!property.computed && property.key.type === "Identifier") {
    return property.key.name;
  }
  return property.key.type === "Literal" &&
    typeof property.key.value === "string"
    ? property.key.value
    : null;
}

function createServiceEnvCheck(context) {
  const services = context.sourceCode.parserServices;
  if (!services || !services.program || !services.esTreeNodeToTSNodeMap) {
    return () => false;
  }
  const checker = services.program.getTypeChecker();
  return (node) => {
    const type = checker.getTypeAtLocation(
      services.esTreeNodeToTSNodeMap.get(node),
    );
    const alias = type.aliasSymbol ?? type.getSymbol();
    return alias !== undefined && alias.getName() === SERVICE_ENV_TYPE;
  };
}

export const envOnlyInConfig = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      serviceVariable:
        "process.env.{{name}} se lee fuera de la config de servicios. Si cada archivo lee su variable, el adapter que corre puede no ser el que se loguea al arrancar y una config a medias falla tarde, en el primer request. Arreglo: usa los resolvers de @/server/services (resolveDatabase, resolveStorage, resolveAnalytics, resolveAuth) o pasa readServiceEnv() (PUBLIC_ANALYTICS_ENV en el cliente) al lector puro del adapter. Ver: planning/self-host-ports/spec.md, Guardrails.",
      wholeEnv:
        "process.env se usa entero o con una clave dinámica fuera de la config de servicios, y así puede leer variables de servicios sin pasar por la detección. Arreglo: pasa readServiceEnv() de @/server/services o lee la variable por nombre literal. Ver: planning/self-host-ports/spec.md, Guardrails.",
      serviceEnvRead:
        "Lees {{name}} de ServiceEnv fuera de la config del adaptador. Esquiva la detección y el log de arranque. Arreglo: mueve la lectura a un lector puro read<Id>Config(env) en <adaptador>.config.ts. Ver: planning/self-host-ports/spec.md, Guardrails.",
    },
  },
  create(context) {
    const isServiceEnv = createServiceEnvCheck(context);
    const reportServiceEnvRead = (node, name) => {
      if (name !== null && !SERVICE_VARIABLE.test(name)) return;
      context.report({
        node,
        messageId: "serviceEnvRead",
        data: { name: name === null ? "una clave dinámica" : name },
      });
    };
    return {
      VariableDeclarator(node) {
        if (node.id.type !== "ObjectPattern" || node.init === null) return;
        if (!isServiceEnv(node.init)) return;
        node.id.properties.forEach((property) =>
          reportServiceEnvRead(property, readPatternKeyName(property)),
        );
      },
      MemberExpression(node) {
        if (!isProcessEnv(node)) {
          if (isServiceEnv(node.object)) {
            reportServiceEnvRead(node, readVariableName(node));
          }
          return;
        }
        const parent = node.parent;
        if (parent.type === "MemberExpression" && parent.object === node) {
          const name = readVariableName(parent);
          if (name === null) {
            context.report({ node: parent, messageId: "wholeEnv" });
            return;
          }
          if (SERVICE_VARIABLE.test(name)) {
            context.report({
              node: parent,
              messageId: "serviceVariable",
              data: { name },
            });
          }
          return;
        }
        context.report({ node, messageId: "wholeEnv" });
      },
    };
  },
};
