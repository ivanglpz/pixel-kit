import { declarationsToCss } from "./css";
import { declarationsToTailwind } from "./tailwind";
import type { Attribute, Markup } from "./types";

const INDENT = "  ";
const MAX_LINE = 80;
const REACT_SAFE_VALUE = /^[^"&<>\\\n\r{}]*$/;
const REACT_SAFE_TEXT = /^[^{}<>&\s]([^{}<>&\n\r]*[^{}<>&\s])?$/;
const SELF_CLOSING: ReadonlySet<string> = new Set([
  "img",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon",
]);
const PRESERVED_ATTRIBUTE = /^(data|aria)-/;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function reactAttributeName(name: string): string {
  return PRESERVED_ATTRIBUTE.test(name)
    ? name
    : name.replace(/-([a-z])/g, (_match, letter: string) =>
        letter.toUpperCase(),
      );
}

function reactAttribute([name, value]: Attribute): string {
  const key = reactAttributeName(name);
  return REACT_SAFE_VALUE.test(value)
    ? `${key}="${value}"`
    : `${key}={${JSON.stringify(value)}}`;
}

function reactText(text: string): string {
  return REACT_SAFE_TEXT.test(text) ? text : `{${JSON.stringify(text)}}`;
}

function reactAttributes(markup: Markup): readonly string[] {
  const className = declarationsToTailwind(markup.declarations);
  return [
    ...markup.attributes.map(reactAttribute),
    ...(className === "" ? [] : [reactAttribute(["className", className])]),
  ];
}

function openingLine(
  tag: string,
  attributes: readonly string[],
  indent: string,
  closing: string,
  canWrap: boolean,
): readonly string[] {
  const single = `${indent}<${[tag, ...attributes].join(" ")}${closing}`;
  return !canWrap || single.length <= MAX_LINE || attributes.length === 0
    ? [single]
    : [
        `${indent}<${tag}`,
        ...attributes.map((attribute) => `${indent}${INDENT}${attribute}`),
        `${indent}${closing.replace(/^ /, "")}`,
      ];
}

function reactLines(markup: Markup, indent: string): readonly string[] {
  const attributes = reactAttributes(markup);
  const { body } = markup;
  if (body.kind === "empty" || (body.kind === "text" && body.text === "")) {
    return openingLine(markup.tag, attributes, indent, " />", true);
  }
  const open = openingLine(markup.tag, attributes, indent, ">", true);
  const close = `${indent}</${markup.tag}>`;
  const inner =
    body.kind === "text"
      ? [`${indent}${INDENT}${reactText(body.text)}`]
      : body.children.flatMap((child) =>
          reactLines(child, `${indent}${INDENT}`),
        );
  return [...open, ...inner, close];
}

function htmlAttributes(markup: Markup): readonly string[] {
  const style = declarationsToCss(markup.declarations);
  const all: readonly Attribute[] = [
    ...markup.attributes,
    ...(style === "" ? [] : ([["style", style]] as const)),
  ];
  return all.map(([name, value]) => `${name}="${escapeHtml(value)}"`);
}

function htmlLines(markup: Markup, indent: string): readonly string[] {
  const attributes = htmlAttributes(markup);
  const { body } = markup;
  if (SELF_CLOSING.has(markup.tag)) {
    return openingLine(markup.tag, attributes, indent, " />", false);
  }
  const open = openingLine(markup.tag, attributes, indent, ">", false);
  const close = `</${markup.tag}>`;
  if (body.kind === "empty") return [`${open.join("\n")}${close}`];
  if (body.kind === "text") {
    return [`${open.join("\n")}${escapeHtml(body.text)}${close}`];
  }
  return [
    ...open,
    ...body.children.flatMap((child) => htmlLines(child, `${indent}${INDENT}`)),
    `${indent}${close}`,
  ];
}

export function printReact(markup: Markup, componentName: string): string {
  return [
    `export function ${componentName}() {`,
    `${INDENT}return (`,
    ...reactLines(markup, `${INDENT}${INDENT}`),
    `${INDENT});`,
    "}",
    "",
  ].join("\n");
}

export function printHtml(markup: Markup): string {
  return `${htmlLines(markup, "").join("\n")}\n`;
}
