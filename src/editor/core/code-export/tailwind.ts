import type { Declaration } from "./types";

const KEYWORD_CLASSES: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  position: { absolute: "absolute", relative: "relative" },
  display: { flex: "flex", block: "block" },
  "flex-direction": { column: "flex-col" },
  "justify-content": {
    "flex-start": "justify-start",
    center: "justify-center",
    "flex-end": "justify-end",
  },
  "text-align": {
    left: "text-left",
    center: "text-center",
    right: "text-right",
    justify: "text-justify",
  },
  "white-space": { "pre-wrap": "whitespace-pre-wrap" },
  "overflow-wrap": { "break-word": "break-words" },
  overflow: { hidden: "overflow-hidden", visible: "overflow-visible" },
  "box-sizing": { "border-box": "box-border" },
  "border-style": { solid: "border-solid", dashed: "border-dashed" },
  "object-fit": { cover: "object-cover" },
  "transform-origin": { "top left": "origin-top-left" },
  "max-width": { none: "max-w-none" },
};

const ARBITRARY_PREFIXES: Readonly<Record<string, string>> = {
  left: "left",
  top: "top",
  width: "w",
  height: "h",
  "background-color": "bg",
  "border-radius": "rounded",
  "border-width": "border",
  "border-color": "border",
  opacity: "opacity",
  "font-size": "text",
  "font-weight": "font",
  "line-height": "leading",
  "box-shadow": "shadow",
};

const ROTATE = /^rotate\((.+)\)$/;

function arbitraryValue(value: string): string {
  return value.replaceAll("_", "\\_").replaceAll(" ", "_");
}

function lookup<Value>(
  table: Readonly<Record<string, Value>>,
  key: string,
): Value | null {
  return Object.hasOwn(table, key) ? (table[key] ?? null) : null;
}

function keywordClass(property: string, value: string): string | null {
  const table = lookup(KEYWORD_CLASSES, property);
  return table === null ? null : lookup(table, value);
}

function arbitraryClass(property: string, value: string): string {
  const prefix = lookup(ARBITRARY_PREFIXES, property);
  const escaped = arbitraryValue(value);
  if (prefix === null) return `[${property}:${escaped}]`;
  return `${prefix}-[${escaped}]`;
}

function transformClass(value: string): string {
  const match = ROTATE.exec(value);
  return match === null
    ? `[transform:${arbitraryValue(value)}]`
    : `rotate-[${arbitraryValue(match[1] ?? "0deg")}]`;
}

function declarationClass([property, value]: Declaration): string {
  if (property === "transform") return transformClass(value);
  if (property === "color") return `text-[color:${arbitraryValue(value)}]`;
  return keywordClass(property, value) ?? arbitraryClass(property, value);
}

export function declarationsToTailwind(
  declarations: readonly Declaration[],
): string {
  return declarations.map(declarationClass).join(" ");
}
