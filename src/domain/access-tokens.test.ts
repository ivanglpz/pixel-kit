import { describe, expect, it } from "vitest";
import {
  ACCESS_TOKEN_NAME_MAX_LENGTH,
  buildConnectSnippet,
  buildConnectSnippets,
  checkTokenName,
  CONNECT_CLIENTS,
  CONNECT_TIMEOUT_MS,
  defaultTokenName,
  FEATURED_CONNECT_CLIENTS,
  mcpServerUrl,
  buildPromptLink,
  resolveConnectStatus,
  TOKEN_PLACEHOLDER,
  type AccessTokenSummary,
  type ConnectClient,
} from "./access-tokens";

const ORIGIN = "https://pixel.example.com";
const MCP_URL = `${ORIGIN}/api/mcp`;
const TOKEN = "pk_test_xxx";
const AUTHORIZATION = `Bearer ${TOKEN}`;

function snippetFor(client: ConnectClient, token: string | null) {
  const snippet = buildConnectSnippets(ORIGIN, token).find(
    (candidate) => candidate.client === client,
  );
  if (snippet === undefined) throw new Error(`No snippet for ${client}`);
  return snippet;
}

function installLinkFor(client: ConnectClient) {
  const link = snippetFor(client, TOKEN).installLink;
  if (link === null) throw new Error(`No install link for ${client}`);
  return link;
}

function base64Param(href: string, name: string): unknown {
  const value = new URLSearchParams(href.split("?")[1]).get(name);
  if (value === null) throw new Error(`No ${name} param in ${href}`);
  return JSON.parse(atob(value));
}

describe("buildConnectSnippets", () => {
  it("returns one snippet per client in tab order", () => {
    expect(
      buildConnectSnippets(ORIGIN, TOKEN).map((snippet) => snippet.client),
    ).toEqual([...CONNECT_CLIENTS]);
  });

  it.each(CONNECT_CLIENTS)(
    "puts the real token and the MCP url in the %s snippet",
    (client) => {
      const { code } = snippetFor(client, TOKEN);
      expect(code).toContain(MCP_URL);
      expect(code).toContain(AUTHORIZATION);
      expect(code).not.toContain(TOKEN_PLACEHOLDER);
    },
  );

  it.each(CONNECT_CLIENTS)(
    "uses the placeholder and no install link for %s without a token",
    (client) => {
      const snippet = snippetFor(client, null);
      expect(snippet.code).toContain(`Bearer ${TOKEN_PLACEHOLDER}`);
      expect(snippet.installLink).toBeNull();
    },
  );

  it("builds the Claude Code command for every project", () => {
    expect(snippetFor("claude-code", TOKEN).code).toBe(
      `claude mcp add --transport http --scope user pixel-kit ${MCP_URL} --header "Authorization: ${AUTHORIZATION}"`,
    );
  });

  it("builds the Gemini CLI command with the http transport", () => {
    expect(snippetFor("gemini-cli", TOKEN).code).toBe(
      `gemini mcp add --scope user --transport http --header "Authorization: ${AUTHORIZATION}" pixel-kit ${MCP_URL}`,
    );
  });
});

describe("buildConnectSnippets config files", () => {
  it("builds the Codex TOML table", () => {
    expect(snippetFor("codex", TOKEN).code).toBe(
      [
        "[mcp_servers.pixel-kit]",
        `url = "${MCP_URL}"`,
        `http_headers = { Authorization = "${AUTHORIZATION}" }`,
      ].join("\n"),
    );
  });

  it("builds valid JSON configs with each client's url key", () => {
    expect(JSON.parse(snippetFor("cursor", TOKEN).code)).toEqual({
      mcpServers: {
        "pixel-kit": {
          url: MCP_URL,
          headers: { Authorization: AUTHORIZATION },
        },
      },
    });
    expect(JSON.parse(snippetFor("windsurf", TOKEN).code)).toEqual({
      mcpServers: {
        "pixel-kit": {
          serverUrl: MCP_URL,
          headers: { Authorization: AUTHORIZATION },
        },
      },
    });
  });
});

describe("buildConnectSnippets client commands", () => {
  it("bridges Claude Desktop through mcp-remote without spaces in args", () => {
    const config = JSON.parse(snippetFor("claude-desktop", TOKEN).code);
    const server = config.mcpServers["pixel-kit"];
    expect(server.command).toBe("npx");
    expect(server.args).toEqual([
      "-y",
      "mcp-remote",
      MCP_URL,
      "--header",
      "Authorization:${AUTH_HEADER}",
    ]);
    expect(server.env).toEqual({ AUTH_HEADER: AUTHORIZATION });
  });

  it("builds a VS Code command whose JSON parses", () => {
    const { code } = snippetFor("vscode", TOKEN);
    const json = code.replace(/^code --add-mcp '/, "").replace(/'$/, "");
    expect(JSON.parse(json)).toEqual({
      name: "pixel-kit",
      type: "http",
      url: MCP_URL,
      headers: { Authorization: AUTHORIZATION },
    });
  });
});

describe("buildConnectSnippets install links", () => {
  it("links Add to Cursor with the server config in base64", () => {
    const { href } = installLinkFor("cursor");
    expect(
      href.startsWith("cursor://anysphere.cursor-deeplink/mcp/install?"),
    ).toBe(true);
    expect(new URLSearchParams(href.split("?")[1]).get("name")).toBe(
      "pixel-kit",
    );
    expect(base64Param(href, "config")).toEqual({
      url: MCP_URL,
      headers: { Authorization: AUTHORIZATION },
    });
  });

  it("links Add to VS Code with the named server config", () => {
    const { href } = installLinkFor("vscode");
    const prefix = "vscode:mcp/install?";
    expect(href.startsWith(prefix)).toBe(true);
    expect(JSON.parse(decodeURIComponent(href.slice(prefix.length)))).toEqual({
      name: "pixel-kit",
      type: "http",
      url: MCP_URL,
      headers: { Authorization: AUTHORIZATION },
    });
  });

  it("only offers install links for Cursor and VS Code", () => {
    expect(
      buildConnectSnippets(ORIGIN, TOKEN)
        .filter((snippet) => snippet.installLink !== null)
        .map((snippet) => snippet.client),
    ).toEqual(["cursor", "vscode"]);
  });
});

describe("buildConnectSnippet", () => {
  it("builds the Gemini CLI command with the token and the MCP url", () => {
    expect(buildConnectSnippet("https://h", "pk_x", "gemini-cli").code).toBe(
      'gemini mcp add --scope user --transport http --header "Authorization: Bearer pk_x" pixel-kit https://h/api/mcp',
    );
  });

  it("adds Claude Code with http transport for every project of the user", () => {
    const { code } = buildConnectSnippet(ORIGIN, TOKEN, "claude-code");

    expect(code).toContain("--transport http --scope user");
    expect(code).toContain(AUTHORIZATION);
  });

  it("offers the Cursor install link only once there is a token", () => {
    expect(
      buildConnectSnippet(ORIGIN, TOKEN, "cursor").installLink,
    ).not.toBeNull();
    expect(buildConnectSnippet(ORIGIN, null, "cursor").installLink).toBeNull();
  });
});

describe("FEATURED_CONNECT_CLIENTS", () => {
  it("features Claude Code, Cursor and Claude Desktop in that order", () => {
    expect([...FEATURED_CONNECT_CLIENTS]).toEqual([
      "claude-code",
      "cursor",
      "claude-desktop",
    ]);
  });

  it("only features clients that have a snippet", () => {
    FEATURED_CONNECT_CLIENTS.forEach((client) =>
      expect(CONNECT_CLIENTS).toContain(client),
    );
  });
});

describe("defaultTokenName", () => {
  const NOV_30 = new Date(2026, 10, 30, 12);

  it("names the token after the client and the day", () => {
    expect(defaultTokenName("gemini-cli", NOV_30, "es")).toBe(
      "Gemini CLI · 30 nov 2026",
    );
  });

  it.each(
    CONNECT_CLIENTS.flatMap((client) => [
      [client, "en"],
      [client, "es"],
    ]),
  )("gives %s in %s a valid name", (client, locale) => {
    const name = defaultTokenName(client, NOV_30, locale);

    expect(name.length).toBeLessThanOrEqual(ACCESS_TOKEN_NAME_MAX_LENGTH);
    expect(checkTokenName(name)).toBeNull();
  });
});

const STARTED_AT = 1_000_000;

function tokenUsedAt(lastUsedAt: string | null): AccessTokenSummary {
  return {
    id: "token-1",
    name: "Claude Code · 30 nov 2026",
    prefix: "pk_abc",
    createdAt: "2026-11-30T12:00:00.000Z",
    lastUsedAt,
  };
}

describe("resolveConnectStatus", () => {
  it("waits while the token was never used", () => {
    expect(
      resolveConnectStatus(tokenUsedAt(null), STARTED_AT + 5000, STARTED_AT),
    ).toEqual({ kind: "waiting", startedAt: STARTED_AT });
  });

  it("waits while the new token is not in the list yet", () => {
    expect(resolveConnectStatus(null, STARTED_AT, STARTED_AT)).toEqual({
      kind: "waiting",
      startedAt: STARTED_AT,
    });
  });

  it("is connected once the token has a last use", () => {
    expect(
      resolveConnectStatus(
        tokenUsedAt("2026-11-30T12:01:00.000Z"),
        STARTED_AT + 5000,
        STARTED_AT,
      ),
    ).toEqual({ kind: "connected" });
  });
});

describe("resolveConnectStatus timeouts", () => {
  it("times out after 10 minutes without a call", () => {
    expect(
      resolveConnectStatus(
        tokenUsedAt(null),
        STARTED_AT + CONNECT_TIMEOUT_MS,
        STARTED_AT,
      ),
    ).toEqual({ kind: "timed-out" });
  });

  it("reports connected even after the timeout", () => {
    expect(
      resolveConnectStatus(
        tokenUsedAt("2026-11-30T12:20:00.000Z"),
        STARTED_AT + CONNECT_TIMEOUT_MS * 2,
        STARTED_AT,
      ),
    ).toEqual({ kind: "connected" });
  });
});

describe("mcpServerUrl", () => {
  it("joins the origin with the MCP path", () => {
    expect(mcpServerUrl("https://example.com")).toBe(
      "https://example.com/api/mcp",
    );
  });
});

describe("buildPromptLink", () => {
  it("loads the prompt into Cursor and Claude Code, encoded", () => {
    expect(buildPromptLink("cursor", "a b&c")).toBe(
      "cursor://anysphere.cursor-deeplink/prompt?text=a%20b%26c",
    );
    expect(buildPromptLink("claude-code", "a b&c")).toBe(
      "claude-cli://open?q=a%20b%26c",
    );
  });

  it("has no link for clients without a prompt deep link", () => {
    expect(buildPromptLink("claude-desktop", "hi")).toBeNull();
  });
});
