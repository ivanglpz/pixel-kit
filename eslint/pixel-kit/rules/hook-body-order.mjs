const BLOCKS = [
  "hooks",
  "valores derivados",
  "handlers",
  "useEffectEvent",
  "efectos",
  "render",
];
const EFFECT_HOOKS = ["useEffect", "useLayoutEffect", "useInsertionEffect"];
const DERIVED_HOOKS = ["useMemo", "useCallback"];
const NESTED_SCOPES = [
  "ArrowFunctionExpression",
  "FunctionExpression",
  "FunctionDeclaration",
];
const IGNORED_STATEMENTS = [
  "TSTypeAliasDeclaration",
  "TSInterfaceDeclaration",
  "EmptyStatement",
];

function isComponentOrHookName(name) {
  return /^[A-Z]/.test(name) || /^use[A-Z0-9]/.test(name);
}

function calleeName(call) {
  if (call.callee.type === "Identifier") return call.callee.name;
  if (
    call.callee.type === "MemberExpression" &&
    call.callee.property.type === "Identifier"
  )
    return call.callee.property.name;
  return null;
}

function isHookName(name) {
  return name !== null && /^use[A-Z0-9]/.test(name);
}

function findHookCalls(node, visitorKeys) {
  if (node === null || typeof node !== "object") return [];
  if (Array.isArray(node))
    return node.flatMap((child) => findHookCalls(child, visitorKeys));
  if (NESTED_SCOPES.includes(node.type)) return [];
  const own =
    node.type === "CallExpression" && isHookName(calleeName(node))
      ? [calleeName(node)]
      : [];
  const children = (visitorKeys[node.type] ?? []).flatMap((key) =>
    findHookCalls(node[key], visitorKeys),
  );
  return [...own, ...children];
}

function blockOfHook(name, resultIsUsed) {
  if (EFFECT_HOOKS.includes(name)) return 4;
  if (name === "useEffectEvent") return 3;
  if (DERIVED_HOOKS.includes(name)) return 1;
  return resultIsUsed ? 0 : 4;
}

function isFunctionInit(init) {
  return (
    init !== null &&
    (init.type === "ArrowFunctionExpression" ||
      init.type === "FunctionExpression")
  );
}

function endsInReturn(statement) {
  if (statement.type === "ReturnStatement") return true;
  if (statement.type !== "BlockStatement") return false;
  return statement.body.at(-1)?.type === "ReturnStatement";
}

function isGuardClause(statement) {
  return (
    statement.type === "IfStatement" &&
    statement.alternate === null &&
    endsInReturn(statement.consequent)
  );
}

function isJsxInit(init) {
  if (init === null) return false;
  if (init.type === "JSXElement" || init.type === "JSXFragment") return true;
  if (init.type === "ConditionalExpression")
    return isJsxInit(init.consequent) || isJsxInit(init.alternate);
  if (init.type === "LogicalExpression") return isJsxInit(init.right);
  return false;
}

function guardBlock(highest) {
  return highest <= 1 ? 1 : 5;
}

function blockOfStatement(statement, visitorKeys) {
  if (IGNORED_STATEMENTS.includes(statement.type)) return null;
  if (statement.type === "FunctionDeclaration") return 2;
  if (statement.type === "ExpressionStatement") {
    const hooks = findHookCalls(statement.expression, visitorKeys);
    return hooks.length > 0 ? blockOfHook(hooks[0], false) : 5;
  }
  if (statement.type === "VariableDeclaration") {
    const inits = statement.declarations.map((declarator) => declarator.init);
    if (inits.every(isFunctionInit)) return 2;
    if (inits.some(isJsxInit)) return 5;
    const hooks = findHookCalls(inits, visitorKeys);
    if (hooks.length === 0) return 1;
    return Math.min(...hooks.map((name) => blockOfHook(name, true)));
  }
  return 5;
}

function functionName(node) {
  if (node.type === "FunctionDeclaration") return node.id?.name ?? null;
  if (
    node.parent?.type === "VariableDeclarator" &&
    node.parent.id.type === "Identifier"
  )
    return node.parent.id.name;
  return null;
}

export const hookBodyOrder = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      outOfOrder:
        "{{current}} después de {{previous}} en `{{name}}`. El cuerpo de un componente o hook va siempre en bloques sin intercalar: hooks → valores derivados y guard clauses (`if (...) return`) → handlers → useEffectEvent → efectos (useEffect y hooks cuyo resultado no se usa) → render (early returns, consts JSX intermedios y el return final); intercalado, cada lector y cada agente copia otro orden. Arreglo: mueve la línea a su bloque; si un hook necesita un valor derivado o un handler, deriva ese valor dentro del hook que lo usa o en un helper de módulo, y si un render temprano necesita ir antes, sepáralo en un componente gate. Ver: skill component-structure.",
    },
  },
  create(context) {
    const { visitorKeys } = context.sourceCode;
    function check(node) {
      const name = functionName(node);
      if (name === null || !isComponentOrHookName(name)) return;
      if (node.body.type !== "BlockStatement") return;
      node.body.body.reduce(
        (highest, statement) => {
          const block = isGuardClause(statement)
            ? guardBlock(highest.block)
            : blockOfStatement(statement, visitorKeys);
          if (block === null) return highest;
          if (block < highest.block) {
            context.report({
              node: statement,
              messageId: "outOfOrder",
              data: {
                current: BLOCKS[block],
                previous: BLOCKS[highest.block],
                name,
              },
            });
            return highest;
          }
          return { block };
        },
        { block: 0 },
      );
    }
    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
};
