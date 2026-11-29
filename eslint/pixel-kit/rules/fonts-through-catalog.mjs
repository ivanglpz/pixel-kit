import { relative, sep } from "node:path";

const FONT_LOADER_FILE = "src/editor/renderer/fonts.ts";
const SERVER_FONTS_FILE = "src/editor/renderer/server/fonts.ts";
const FONT_CATALOG_DIR = "src/editor/core/fonts/";
const FONT_PATH_PATTERN = /^\/fonts(\/|$)/;
const INLINE_FONT_FACE_MARKER = "@font-face";
const REMOTE_FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const REMOTE_FONT_MODULE = "next/font/google";

function isFontPath(text, filePath) {
  return FONT_PATH_PATTERN.test(text) && !filePath.startsWith(FONT_CATALOG_DIR);
}

function isRemoteFont(text) {
  return REMOTE_FONT_HOSTS.some((host) => text.includes(host));
}

export const fontsThroughCatalog = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      outsideCatalog:
        "Fuente cargada por fuera del catálogo. Rompe la carga perezosa y el screenshot del servidor no la tendría. Arreglo: agrégala en scripts/sync-fonts.ts, corre el script y cárgala con loadFontFace (cliente) o registerServerFonts (servidor). Ver: planning/font-catalog/spec.md",
      remoteFont:
        "Fuente descargada de internet (next/font/google o Google Fonts). La app no carga fuentes remotas. Arreglo: para el canvas, agrégala al catálogo con scripts/sync-fonts.ts; para la UI, declárala con @font-face local en src/styles/ui-font.css apuntando a public/fonts. Ver: planning/font-catalog/spec.md",
    },
  },
  create(context) {
    const filePath = relative(context.cwd, context.filename)
      .split(sep)
      .join("/");
    const report = (node) =>
      context.report({ node, messageId: "outsideCatalog" });
    const reportRemote = (node) =>
      context.report({ node, messageId: "remoteFont" });
    const checkText = (node, text) => {
      if (isRemoteFont(text)) reportRemote(node);
      else if (
        isFontPath(text, filePath) ||
        text.includes(INLINE_FONT_FACE_MARKER)
      )
        report(node);
    };

    return {
      ImportDeclaration: (node) => {
        if (node.source.value === REMOTE_FONT_MODULE) reportRemote(node);
      },
      NewExpression: (node) => {
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "FontFace" &&
          filePath !== FONT_LOADER_FILE
        )
          report(node);
      },
      MemberExpression: (node) => {
        if (
          node.object.type === "Identifier" &&
          node.object.name === "GlobalFonts" &&
          node.property.type === "Identifier" &&
          node.property.name.startsWith("register") &&
          filePath !== SERVER_FONTS_FILE
        )
          report(node);
      },
      Literal: (node) => {
        if (typeof node.value === "string") checkText(node, node.value);
      },
      TemplateElement: (node) => {
        if (typeof node.value.cooked === "string")
          checkText(node, node.value.cooked);
      },
      JSXText: (node) => checkText(node, node.value),
    };
  },
};
