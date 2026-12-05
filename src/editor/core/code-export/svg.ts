import type { Attribute, Markup } from "./types";

const SVG_DATA_PREFIX = "data:image/svg+xml;charset=utf-8,";
const TAG_PATTERN = /<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z:-]+="[^"]*")*)\s*(\/?)>/g;
const ATTRIBUTE_PATTERN = /([a-zA-Z:-]+)="([^"]*)"/g;
const ALLOWED_TAGS: ReadonlySet<string> = new Set([
  "svg",
  "g",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon",
]);
const ALLOWED_ATTRIBUTES: ReadonlySet<string> = new Set([
  "xmlns",
  "width",
  "height",
  "viewBox",
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-opacity",
  "fill-opacity",
  "fill-rule",
  "clip-rule",
  "opacity",
  "d",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "x",
  "y",
  "x1",
  "x2",
  "y1",
  "y2",
  "points",
  "transform",
]);

interface Token {
  readonly closing: boolean;
  readonly selfClosing: boolean;
  readonly tag: string;
  readonly attributes: readonly Attribute[];
}

interface Parsed {
  readonly nodes: readonly Markup[];
  readonly next: number;
}

function attributesOf(source: string): readonly Attribute[] {
  return [...source.matchAll(ATTRIBUTE_PATTERN)].flatMap((match) => {
    const [, name, value] = match;
    return name === undefined || value === undefined
      ? []
      : ([[name, value]] as const);
  });
}

function tokensOf(svg: string): readonly Token[] {
  return [...svg.matchAll(TAG_PATTERN)].flatMap((match): readonly Token[] => {
    const [, closing, tag, attributes, selfClosing] = match;
    return tag === undefined || attributes === undefined
      ? []
      : [
          {
            closing: closing === "/",
            tag,
            attributes: attributesOf(attributes),
            selfClosing: selfClosing === "/",
          },
        ];
  });
}

function isAllowed(tokens: readonly Token[]): boolean {
  return tokens.every(
    (token) =>
      ALLOWED_TAGS.has(token.tag) &&
      token.attributes.every(([name]) => ALLOWED_ATTRIBUTES.has(name)),
  );
}

function withSiblings(
  tokens: readonly Token[],
  node: Markup,
  next: number,
): Parsed | null {
  const rest = parseFrom(tokens, next);
  return rest === null
    ? null
    : { nodes: [node, ...rest.nodes], next: rest.next };
}

function parseFrom(tokens: readonly Token[], start: number): Parsed | null {
  const token = tokens[start];
  if (token === undefined || token.closing) return { nodes: [], next: start };
  const base = {
    tag: token.tag,
    attributes: token.attributes,
    declarations: [],
    warnings: [],
  };
  if (token.selfClosing) {
    return withSiblings(
      tokens,
      { ...base, body: { kind: "empty" } },
      start + 1,
    );
  }
  const inner = parseFrom(tokens, start + 1);
  const closing = inner === null ? undefined : tokens[inner.next];
  if (inner === null || closing === undefined) return null;
  if (!closing.closing || closing.tag !== token.tag) return null;
  const body: Markup["body"] =
    inner.nodes.length === 0
      ? { kind: "empty" }
      : { kind: "children", children: inner.nodes };
  return withSiblings(tokens, { ...base, body }, inner.next + 1);
}

function decodeSvg(source: string): string | null {
  try {
    return decodeURIComponent(source.slice(SVG_DATA_PREFIX.length));
  } catch {
    return null;
  }
}

export function parseIconSvg(source: string): Markup | null {
  if (!source.startsWith(SVG_DATA_PREFIX)) return null;
  const svg = decodeSvg(source);
  if (svg === null) return null;
  if (svg.replace(TAG_PATTERN, "").trim() !== "") return null;
  const tokens = tokensOf(svg);
  if (!isAllowed(tokens)) return null;
  const parsed = parseFrom(tokens, 0);
  if (parsed === null || parsed.next !== tokens.length) return null;
  const [root] = parsed.nodes;
  return parsed.nodes.length === 1 && root !== undefined && root.tag === "svg"
    ? root
    : null;
}
