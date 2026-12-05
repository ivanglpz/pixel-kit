export const ACCESS_TOKEN_LIMIT = 10;
export const ACCESS_TOKEN_NAME_MAX_LENGTH = 60;
export const TOKEN_PLACEHOLDER = "<your-token>";
export const MCP_PATH = "/api/mcp";
export const MCP_GUIDE_PATH = "/tutorials/mcp";
export const MCP_LANDING_PATH = "/mcp";

export function mcpServerUrl(origin: string): string {
  return `${origin}${MCP_PATH}`;
}

export interface AccessTokenSummary {
  readonly id: string;
  readonly name: string;
  readonly prefix: string;
  readonly createdAt: string;
  readonly lastUsedAt: string | null;
}

export interface CreatedAccessToken extends AccessTokenSummary {
  readonly token: string;
}

export type TokenListStatus = "loading" | "error" | "empty" | "ready";

const MCP_SERVER_NAME = "pixel-kit";

export const CONNECT_CLIENTS = [
  "claude-code",
  "codex",
  "cursor",
  "vscode",
  "windsurf",
  "claude-desktop",
  "gemini-cli",
] as const;
export type ConnectClient = (typeof CONNECT_CLIENTS)[number];

export interface ConnectInstallLink {
  readonly href: string;
}

export interface ConnectInstruction {
  readonly key: "terminal" | "file" | "fileRefresh" | "claudeDesktop";
  readonly path: string;
  readonly isAlternative: boolean;
}

export interface ConnectSnippet {
  readonly client: ConnectClient;
  readonly label: string;
  readonly instruction: ConnectInstruction;
  readonly codeKind: "command" | "config";
  readonly code: string;
  readonly installLink: ConnectInstallLink | null;
}

export type TokenNameIssue = "nameRequired" | "nameTooLong";

export function checkTokenName(name: string): TokenNameIssue | null {
  const trimmed = name.trim();
  if (trimmed === "") return "nameRequired";
  if (trimmed.length > ACCESS_TOKEN_NAME_MAX_LENGTH) return "nameTooLong";
  return null;
}

export function validateTokenName(name: string): string | null {
  const issue = checkTokenName(name);
  if (issue === "nameRequired") return "Enter a name for the token";
  if (issue === "nameTooLong") {
    return `Use ${ACCESS_TOKEN_NAME_MAX_LENGTH} characters or fewer`;
  }
  return null;
}

export function resolveTokenListStatus({
  isPending,
  isError,
  tokenCount,
}: {
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly tokenCount: number;
}): TokenListStatus {
  if (isPending) return "loading";
  if (isError && tokenCount === 0) return "error";
  if (tokenCount === 0) return "empty";
  return "ready";
}

function toJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

function buildCursorInstallLink(url: string, authorization: string): string {
  const config = btoa(
    JSON.stringify({ url, headers: { Authorization: authorization } }),
  );
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=${MCP_SERVER_NAME}&config=${encodeURIComponent(config)}`;
}

function buildVsCodeInstallLink(url: string, authorization: string): string {
  const config = JSON.stringify({
    name: MCP_SERVER_NAME,
    type: "http",
    url,
    headers: { Authorization: authorization },
  });
  return `vscode:mcp/install?${encodeURIComponent(config)}`;
}

interface SnippetContext {
  readonly url: string;
  readonly authorization: string;
  readonly hasToken: boolean;
}

const TERMINAL_INSTRUCTION = {
  key: "terminal",
  path: "",
  isAlternative: false,
} as const;

function claudeCodeSnippet(context: SnippetContext): ConnectSnippet {
  return {
    client: "claude-code",
    label: "Claude Code",
    instruction: TERMINAL_INSTRUCTION,
    codeKind: "command",
    code: `claude mcp add --transport http --scope user ${MCP_SERVER_NAME} ${context.url} --header "Authorization: ${context.authorization}"`,
    installLink: null,
  };
}

function codexSnippet(context: SnippetContext): ConnectSnippet {
  return {
    client: "codex",
    label: "Codex",
    instruction: {
      key: "file",
      path: "~/.codex/config.toml",
      isAlternative: false,
    },
    codeKind: "config",
    code: [
      `[mcp_servers.${MCP_SERVER_NAME}]`,
      `url = "${context.url}"`,
      `http_headers = { Authorization = "${context.authorization}" }`,
    ].join("\n"),
    installLink: null,
  };
}

function cursorSnippet(context: SnippetContext): ConnectSnippet {
  const { url, authorization, hasToken } = context;
  return {
    client: "cursor",
    label: "Cursor",
    instruction: {
      key: "file",
      path: "~/.cursor/mcp.json",
      isAlternative: hasToken,
    },
    codeKind: "config",
    code: toJson({
      mcpServers: {
        [MCP_SERVER_NAME]: { url, headers: { Authorization: authorization } },
      },
    }),
    installLink: hasToken
      ? { href: buildCursorInstallLink(url, authorization) }
      : null,
  };
}

function vscodeSnippet(context: SnippetContext): ConnectSnippet {
  const { url, authorization, hasToken } = context;
  return {
    client: "vscode",
    label: "VS Code",
    instruction: { ...TERMINAL_INSTRUCTION, isAlternative: hasToken },
    codeKind: "command",
    code: `code --add-mcp '${JSON.stringify({ name: MCP_SERVER_NAME, type: "http", url, headers: { Authorization: authorization } })}'`,
    installLink: hasToken
      ? { href: buildVsCodeInstallLink(url, authorization) }
      : null,
  };
}

function windsurfSnippet(context: SnippetContext): ConnectSnippet {
  return {
    client: "windsurf",
    label: "Windsurf",
    instruction: {
      key: "fileRefresh",
      path: "~/.codeium/windsurf/mcp_config.json",
      isAlternative: false,
    },
    codeKind: "config",
    code: toJson({
      mcpServers: {
        [MCP_SERVER_NAME]: {
          serverUrl: context.url,
          headers: { Authorization: context.authorization },
        },
      },
    }),
    installLink: null,
  };
}

function claudeDesktopSnippet(context: SnippetContext): ConnectSnippet {
  return {
    client: "claude-desktop",
    label: "Claude Desktop",
    instruction: {
      key: "claudeDesktop",
      path: "claude_desktop_config.json",
      isAlternative: false,
    },
    codeKind: "config",
    code: toJson({
      mcpServers: {
        [MCP_SERVER_NAME]: {
          command: "npx",
          args: [
            "-y",
            "mcp-remote",
            context.url,
            "--header",
            "Authorization:${AUTH_HEADER}",
          ],
          env: { AUTH_HEADER: context.authorization },
        },
      },
    }),
    installLink: null,
  };
}

function geminiCliSnippet(context: SnippetContext): ConnectSnippet {
  return {
    client: "gemini-cli",
    label: "Gemini CLI",
    instruction: TERMINAL_INSTRUCTION,
    codeKind: "command",
    code: `gemini mcp add --scope user --transport http --header "Authorization: ${context.authorization}" ${MCP_SERVER_NAME} ${context.url}`,
    installLink: null,
  };
}

export function buildConnectSnippets(
  origin: string,
  token: string | null,
): readonly ConnectSnippet[] {
  const context: SnippetContext = {
    url: mcpServerUrl(origin),
    authorization: `Bearer ${token ?? TOKEN_PLACEHOLDER}`,
    hasToken: token !== null,
  };
  return [
    claudeCodeSnippet(context),
    codexSnippet(context),
    cursorSnippet(context),
    vscodeSnippet(context),
    windsurfSnippet(context),
    claudeDesktopSnippet(context),
    geminiCliSnippet(context),
  ];
}

export const FEATURED_CONNECT_CLIENTS = [
  "claude-code",
  "cursor",
  "claude-desktop",
] as const satisfies readonly ConnectClient[];
export type FeaturedConnectClient = (typeof FEATURED_CONNECT_CLIENTS)[number];

export type McpCopySurface = "connect" | "settings" | "docs";

export type TokenCreationSource = "settings" | "connect";

export const CONNECT_TIMEOUT_MS = 10 * 60 * 1000;

export type ConnectStatus =
  | { readonly kind: "idle" }
  | { readonly kind: "waiting"; readonly startedAt: number }
  | { readonly kind: "connected" }
  | { readonly kind: "timed-out" };

export function buildConnectSnippet(
  origin: string,
  token: string | null,
  client: ConnectClient,
): ConnectSnippet {
  const snippet = buildConnectSnippets(origin, token).find(
    (candidate) => candidate.client === client,
  );
  if (snippet === undefined) throw new Error(`Unknown MCP client: ${client}`);
  return snippet;
}

export function connectClientLabel(client: ConnectClient): string {
  return buildConnectSnippet("", null, client).label;
}

export function toFeaturedConnectClient(
  value: string,
): FeaturedConnectClient | null {
  return FEATURED_CONNECT_CLIENTS.find((client) => client === value) ?? null;
}

export function defaultTokenName(
  client: ConnectClient,
  date: Date,
  locale: string,
): string {
  const label = connectClientLabel(client);
  const day = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  return `${label} · ${day}`.slice(0, ACCESS_TOKEN_NAME_MAX_LENGTH);
}

export function resolveConnectStatus(
  token: AccessTokenSummary | null,
  now: number,
  startedAt: number,
): ConnectStatus {
  if (token !== null && token.lastUsedAt !== null) return { kind: "connected" };
  if (now - startedAt >= CONNECT_TIMEOUT_MS) return { kind: "timed-out" };
  return { kind: "waiting", startedAt };
}

export function buildPromptLink(
  client: ConnectClient,
  prompt: string,
): string | null {
  const text = encodeURIComponent(prompt);
  if (client === "cursor") {
    return `cursor://anysphere.cursor-deeplink/prompt?text=${text}`;
  }
  if (client === "claude-code") return `claude-cli://open?q=${text}`;
  return null;
}
