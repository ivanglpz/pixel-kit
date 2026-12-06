export const DESIGN_WIDGET_URI = "ui://widget/design-viewer-v1.html";
export const WIDGET_MIME_TYPE = "text/html;profile=mcp-app";
export const TOOL_RESULT_METHOD = "ui/notifications/tool-result";

export interface WidgetLabels {
  readonly pages: string;
  readonly openFailed: string;
}

export type WidgetLabelSet = Readonly<Record<"en" | "es", WidgetLabels>>;

export interface WidgetPage {
  readonly id: string;
  readonly name: string;
}

export interface ToolResultView {
  readonly projectId: string;
  readonly projectName: string;
  readonly pageId: string;
  readonly rev: number;
  readonly pages: readonly WidgetPage[];
  readonly truncated: boolean;
  readonly embedUrls: Readonly<Record<"en" | "es", string>> | null;
  readonly expiresAt: number | null;
}

export interface FrameState {
  readonly src: string;
  readonly pageId: string;
  readonly rev: number;
  readonly expiresAt: number;
}

type EmbedLinks = Pick<ToolResultView, "embedUrls" | "expiresAt">;
type StructuredView = Omit<ToolResultView, "embedUrls" | "expiresAt">;

export interface ParserKit {
  readonly isRecord: (value: unknown) => value is Record<string, unknown>;
  readonly isText: (value: unknown) => value is string;
  readonly isCount: (value: unknown) => value is number;
  readonly readPages: (
    pages: readonly unknown[],
    kit: ParserKit,
  ) => readonly WidgetPage[];
  readonly readEmbed: (source: unknown, kit: ParserKit) => EmbedLinks | null;
  readonly readStructured: (
    structured: unknown,
    kit: ParserKit,
  ) => StructuredView | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

function readPages(
  pages: readonly unknown[],
  kit: ParserKit,
): readonly WidgetPage[] {
  return pages.flatMap((page) =>
    kit.isRecord(page) && kit.isText(page.id) && typeof page.name === "string"
      ? [{ id: page.id, name: page.name }]
      : [],
  );
}

function readEmbed(source: unknown, kit: ParserKit): EmbedLinks | null {
  if (!kit.isRecord(source) || !kit.isRecord(source.embedUrls)) return null;
  const { en, es } = source.embedUrls;
  const expiresAt = source.expiresAt;
  if (!kit.isText(en) || !kit.isText(es) || typeof expiresAt !== "number") {
    return null;
  }
  return { embedUrls: { en, es }, expiresAt };
}

function readStructured(
  structured: unknown,
  kit: ParserKit,
): StructuredView | null {
  if (!kit.isRecord(structured)) return null;
  const { projectId, projectName, pageId, rev, pages, truncated } = structured;
  if (
    !kit.isText(projectId) ||
    typeof projectName !== "string" ||
    !kit.isText(pageId) ||
    !kit.isCount(rev) ||
    !Array.isArray(pages) ||
    typeof truncated !== "boolean"
  ) {
    return null;
  }
  return {
    projectId,
    projectName,
    pageId,
    rev,
    pages: kit.readPages(pages, kit),
    truncated,
  };
}

export function parseToolResultWith(
  data: unknown,
  kit: ParserKit,
): ToolResultView | null {
  if (
    !kit.isRecord(data) ||
    data.jsonrpc !== "2.0" ||
    data.method !== "ui/notifications/tool-result" ||
    !kit.isRecord(data.params)
  ) {
    return null;
  }
  const params = data.params;
  const view = kit.readStructured(params.structuredContent, kit);
  if (view === null) return null;
  const embed =
    kit.readEmbed(params._meta, kit) ??
    kit.readEmbed(params.structuredContent, kit);
  return {
    ...view,
    embedUrls: embed === null ? null : embed.embedUrls,
    expiresAt: embed === null ? null : embed.expiresAt,
  };
}

const PARSER_KIT: ParserKit = {
  isRecord,
  isText,
  isCount,
  readPages,
  readEmbed,
  readStructured,
};

export const parseToolResultMessage = (data: unknown): ToolResultView | null =>
  parseToolResultWith(data, PARSER_KIT);

export function nextFrameSrc(
  current: FrameState | null,
  incoming: FrameState,
  now: number,
): FrameState {
  if (current === null) return incoming;
  if (now >= current.expiresAt) return incoming;
  if (incoming.rev < current.rev) return current;
  const changed =
    incoming.pageId !== current.pageId || incoming.rev !== current.rev;
  return changed ? incoming : current;
}

export function buildWidgetResourceMeta(origin: string) {
  return {
    ui: {
      prefersBorder: true,
      domain: origin,
      csp: {
        frameDomains: [origin],
        connectDomains: [],
        resourceDomains: [],
      },
    },
    "openai/widgetDomain": origin,
    "openai/widgetCSP": { frame_domains: [origin] },
  };
}

function toScriptJson(value: unknown): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

const WIDGET_STYLE = [
  ":root{color-scheme:light dark}",
  "body{margin:0;font:14px system-ui,sans-serif}",
  ".bar{padding:8px 12px}",
  "select{max-width:100%;padding:4px 8px;font:inherit}",
  "iframe{display:block;width:100%;height:480px;border:0}",
  "#notice{margin:0;padding:12px}",
].join("");

const WIDGET_SCRIPT = [
  'const language = navigator.language.toLowerCase().startsWith("es") ? "es" : "en";',
  "const labels = config.labels[language];",
  'const frame = document.getElementById("frame");',
  'const bar = document.getElementById("bar");',
  'const select = document.getElementById("pages");',
  'const notice = document.getElementById("notice");',
  "let current = null;",
  "let projectId = null;",
  "function say(text) {",
  "  notice.textContent = text;",
  '  notice.hidden = text === "";',
  "}",
  "function renderPages(view) {",
  "  bar.hidden = view.pages.length < 2;",
  '  select.setAttribute("aria-label", labels.pages);',
  "  select.replaceChildren(",
  "    ...view.pages.map((page) => {",
  '      const option = document.createElement("option");',
  "      option.value = page.id;",
  "      option.textContent = page.name;",
  "      option.selected = page.id === view.pageId;",
  "      return option;",
  "    }),",
  "  );",
  "}",
  "function apply(view) {",
  "  const src = view.embedUrls === null ? null : view.embedUrls[language];",
  '  if (src === null || !src.startsWith(config.origin + "/")) {',
  "    say(labels.openFailed);",
  "    return;",
  "  }",
  "  const incoming = { src, pageId: view.pageId, rev: view.rev, expiresAt: view.expiresAt };",
  "  const next = nextFrameSrc(current, incoming, Date.now());",
  "  if (current !== null && next === current && view.pageId !== current.pageId) return;",
  "  projectId = view.projectId;",
  "  renderPages(view);",
  "  frame.title = view.projectName;",
  "  if (next !== current) {",
  "    current = next;",
  "    frame.src = next.src;",
  "  }",
  '  say("");',
  "}",
  "function toMessage(params) {",
  `  return { jsonrpc: "2.0", method: ${JSON.stringify(TOOL_RESULT_METHOD)}, params };`,
  "}",
  "let picks = 0;",
  'select.addEventListener("change", async () => {',
  "  const pageId = select.value;",
  "  const ticket = ++picks;",
  "  try {",
  '    const result = await window.openai.callTool("show_design", { projectId, pageId });',
  "    if (ticket !== picks) return;",
  "    const view = parseToolResultMessage(toMessage(result));",
  '    if (view === null) throw new Error("unexpected result");',
  "    apply(view);",
  "  } catch {",
  "    if (ticket !== picks) return;",
  "    select.value = current === null ? pageId : current.pageId;",
  "    say(labels.openFailed);",
  "  }",
  "});",
  'window.addEventListener("message", (event) => {',
  "  if (event.source !== window.parent) return;",
  "  const view = parseToolResultMessage(event.data);",
  "  if (view !== null) apply(view);",
  "});",
  "if (window.openai && window.openai.toolOutput) {",
  "  const view = parseToolResultMessage(",
  "    toMessage({",
  "      structuredContent: window.openai.toolOutput,",
  "      _meta: window.openai.toolResponseMetadata,",
  "    }),",
  "  );",
  "  if (view !== null) apply(view);",
  "}",
].join("\n");

const KIT_ENTRIES = [
  ["isRecord", isRecord],
  ["isText", isText],
  ["isCount", isCount],
  ["readPages", readPages],
  ["readEmbed", readEmbed],
  ["readStructured", readStructured],
] as const;

export function buildDesignWidgetHtml(
  origin: string,
  labels: WidgetLabelSet,
): string {
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<style>${WIDGET_STYLE}</style>`,
    "</head>",
    "<body>",
    '<div class="bar" id="bar" hidden><select id="pages"></select></div>',
    '<p id="notice" role="status" hidden></p>',
    '<iframe id="frame" title="" sandbox="allow-scripts allow-same-origin"></iframe>',
    "<script>",
    `const config = ${toScriptJson({ origin, labels })};`,
    `const kit = { ${KIT_ENTRIES.map(([name, fn]) => `${name}: (${fn.toString()})`).join(", ")} };`,
    `const parseToolResultWith = (${parseToolResultWith.toString()});`,
    "const parseToolResultMessage = (data) => parseToolResultWith(data, kit);",
    `const nextFrameSrc = (${nextFrameSrc.toString()});`,
    WIDGET_SCRIPT,
    "</script>",
    "</body>",
    "</html>",
  ].join("\n");
}
