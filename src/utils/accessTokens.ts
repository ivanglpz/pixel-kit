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

export const CONNECT_CLIENTS = ["claude-code", "codex", "cursor"] as const;
export type ConnectClient = (typeof CONNECT_CLIENTS)[number];

export interface ConnectSnippet {
  readonly client: ConnectClient;
  readonly label: string;
  readonly instruction: string;
  readonly copyLabel: string;
  readonly copiedMessage: string;
  readonly code: string;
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

export function buildConnectSnippets(
  origin: string,
  token: string,
): readonly ConnectSnippet[] {
  const url = `${origin}${MCP_PATH}`;
  const authorization = `Bearer ${token}`;
  return [
    {
      client: "claude-code",
      label: "Claude Code",
      instruction: "Run this in your terminal:",
      copyLabel: "Copy command",
      copiedMessage: "Command copied",
      code: `claude mcp add --transport http pixel-kit ${url} --header "Authorization: ${authorization}"`,
    },
    {
      client: "codex",
      label: "Codex",
      instruction: "Add this to ~/.codex/config.toml:",
      copyLabel: "Copy config",
      copiedMessage: "Config copied",
      code: [
        "[mcp_servers.pixel-kit]",
        `url = "${url}"`,
        `http_headers = { Authorization = "${authorization}" }`,
      ].join("\n"),
    },
    {
      client: "cursor",
      label: "Cursor",
      instruction: "Add this to .cursor/mcp.json:",
      copyLabel: "Copy config",
      copiedMessage: "Config copied",
      code: JSON.stringify(
        {
          mcpServers: {
            "pixel-kit": { url, headers: { Authorization: authorization } },
          },
        },
        null,
        2,
      ),
    },
  ];
}
