import { repoPath } from "../utils/paths.mjs";

const FEATURE_FILE = /^src\/features\/[^/]+\/(.+)$/;
const LAYER_FOLDERS = new Set([
  "components",
  "hooks",
  "services",
  "stores",
  "utils",
]);
const ROOT_FILES = new Set(["index.ts", "types.ts", "constants.ts"]);

export const featureFolders = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      unknownFolder:
        "Carpeta no prevista en una feature ({{folder}}/). helpers/, lib/ o common/ juntan cosas sin dueño y se vuelven el cajón de todo. Arreglo: componente → components/, hook → hooks/, HTTP → services/, store → stores/, puro → utils/. Ver: skill feature-architecture §3.",
      unknownRootFile:
        "Archivo suelto en la raíz de una feature ({{file}}). En la raíz solo van index.ts, types.ts y constants.ts; lo demás pierde la capa que dice qué es. Arreglo: componente → components/, hook → hooks/, HTTP → services/, store → stores/, puro → utils/. Ver: skill feature-architecture §3.",
    },
  },
  create(context) {
    const match = FEATURE_FILE.exec(repoPath(context));
    if (match === null) return {};
    const [first, ...nested] = match[1].split("/");
    if (nested.length === 0) {
      if (ROOT_FILES.has(first)) return {};
      return {
        Program: (node) =>
          context.report({
            node,
            messageId: "unknownRootFile",
            data: { file: first },
          }),
      };
    }
    if (LAYER_FOLDERS.has(first)) return {};
    return {
      Program: (node) =>
        context.report({
          node,
          messageId: "unknownFolder",
          data: { folder: first },
        }),
    };
  },
};
