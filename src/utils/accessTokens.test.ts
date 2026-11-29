import { describe, expect, it } from "vitest";
import {
  buildConnectSnippets,
  CONNECT_CLIENTS,
  TOKEN_PLACEHOLDER,
  type ConnectClient,
} from "./accessTokens";

const ORIGIN = "https://pixel.example.com";
const MCP_URL = `${ORIGIN}/api/mcp`;
const TOKEN = "pk_live_a1b2c3";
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

  it("links Add to Cursor with the server config in base64", () => {
    const link = installLinkFor("cursor");
    expect(link.label).toBe("Add to Cursor");
    const { href } = link;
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
    const link = installLinkFor("vscode");
    expect(link.label).toBe("Add to VS Code");
    const { href } = link;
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
