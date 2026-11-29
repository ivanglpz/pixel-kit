export const ACCESS_TOKEN_LIMIT = 10;
export const ACCESS_TOKEN_NAME_MAX_LENGTH = 60;
export const TOKEN_PLACEHOLDER = "<your-token>";
export const MCP_PATH = "/api/mcp";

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
  readonly label: string;
  readonly href: string;
}

export interface ConnectSnippet {
  readonly client: ConnectClient;
  readonly label: string;
  readonly instruction: string;
  readonly copyLabel: string;
  readonly copiedMessage: string;
  readonly code: string;
  readonly installLink: ConnectInstallLink | null;
}

export function validateTokenName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed === "") return "Enter a name for the token";
  if (trimmed.length > ACCESS_TOKEN_NAME_MAX_LENGTH) {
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

export function describeTokenUsage(
  token: Pick<AccessTokenSummary, "prefix">,
  createdLabel: string,
  lastUsedLabel: string | null,
): string {
  const usage =
    lastUsedLabel === null ? "Never used" : `Last used ${lastUsedLabel}`;
  return `${token.prefix} · Created ${createdLabel} · ${usage}`;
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

export function buildConnectSnippets(
  origin: string,
  token: string | null,
): readonly ConnectSnippet[] {
  const url = `${origin}${MCP_PATH}`;
  const authorization = `Bearer ${token ?? TOKEN_PLACEHOLDER}`;
  const hasToken = token !== null;
  const addThis = hasToken ? "Or add this" : "Add this";
  const runThis = hasToken ? "Or run this" : "Run this";
  const command = {
    copyLabel: "Copy command",
    copiedMessage: "Command copied",
  };
  const config = { copyLabel: "Copy config", copiedMessage: "Config copied" };
  return [
    {
      client: "claude-code",
      label: "Claude Code",
      instruction: "Run this in your terminal:",
      ...command,
      code: `claude mcp add --transport http --scope user ${MCP_SERVER_NAME} ${url} --header "Authorization: ${authorization}"`,
      installLink: null,
    },
    {
      client: "codex",
      label: "Codex",
      instruction: "Add this to ~/.codex/config.toml:",
      ...config,
      code: [
        `[mcp_servers.${MCP_SERVER_NAME}]`,
        `url = "${url}"`,
        `http_headers = { Authorization = "${authorization}" }`,
      ].join("\n"),
      installLink: null,
    },
    {
      client: "cursor",
      label: "Cursor",
      instruction: `${addThis} to ~/.cursor/mcp.json:`,
      ...config,
      code: toJson({
        mcpServers: {
          [MCP_SERVER_NAME]: { url, headers: { Authorization: authorization } },
        },
      }),
      installLink: hasToken
        ? {
            label: "Add to Cursor",
            href: buildCursorInstallLink(url, authorization),
          }
        : null,
    },
    {
      client: "vscode",
      label: "VS Code",
      instruction: `${runThis} in your terminal:`,
      ...command,
      code: `code --add-mcp '${JSON.stringify({ name: MCP_SERVER_NAME, type: "http", url, headers: { Authorization: authorization } })}'`,
      installLink: hasToken
        ? {
            label: "Add to VS Code",
            href: buildVsCodeInstallLink(url, authorization),
          }
        : null,
    },
    {
      client: "windsurf",
      label: "Windsurf",
      instruction:
        "Add this to ~/.codeium/windsurf/mcp_config.json, then refresh the MCP panel:",
      ...config,
      code: toJson({
        mcpServers: {
          [MCP_SERVER_NAME]: {
            serverUrl: url,
            headers: { Authorization: authorization },
          },
        },
      }),
      installLink: null,
    },
    {
      client: "claude-desktop",
      label: "Claude Desktop",
      instruction:
        "Needs Node.js. Open Settings → Developer → Edit Config, add this to claude_desktop_config.json and restart Claude:",
      ...config,
      code: toJson({
        mcpServers: {
          [MCP_SERVER_NAME]: {
            command: "npx",
            args: [
              "-y",
              "mcp-remote",
              url,
              "--header",
              "Authorization:${AUTH_HEADER}",
            ],
            env: { AUTH_HEADER: authorization },
          },
        },
      }),
      installLink: null,
    },
    {
      client: "gemini-cli",
      label: "Gemini CLI",
      instruction: "Run this in your terminal:",
      ...command,
      code: `gemini mcp add --scope user --transport http --header "Authorization: ${authorization}" ${MCP_SERVER_NAME} ${url}`,
      installLink: null,
    },
  ];
}
