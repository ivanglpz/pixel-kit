# pixel-kit MCP server

pixel-kit exposes its design canvas to AI tools through the [Model Context Protocol](https://modelcontextprotocol.io). Once connected, Claude Code, Codex, Cursor, VS Code, Windsurf, Claude Desktop or Gemini CLI can read your projects, design new pages and check their work with screenshots.

- **Endpoint:** `<pixel-kit-url>/api/mcp` (Streamable HTTP, `POST` only)
- **Auth:** `Authorization: Bearer <your-token>` with a personal access token

## 1. Create a token

1. Open pixel-kit and go to **Settings → Integrations → Access tokens** (profile menu in the top bar).
2. Name the token (for example `Laptop – Claude Code`) and click **Create token**.
3. Copy it now: it is shown only once. The **How to connect** tabs below it already have the token filled in, so you can copy a ready-made command or click **Add to Cursor** / **Add to VS Code**.

A token can read and edit everything you can. Treat it like a password, keep it out of shared config files and revoke it from the same screen when you no longer need it. Each account can have up to 10 tokens.

## 2. Connect your tool

In every example, replace `<pixel-kit-url>` with the address you open pixel-kit at (for example `https://pixel-kit.example.com`) and `<your-token>` with your token. The Settings screen does both for you.

### Claude Code

```sh
claude mcp add --transport http --scope user pixel-kit <pixel-kit-url>/api/mcp --header "Authorization: Bearer <your-token>"
```

Run `/mcp` inside Claude Code to check that `pixel-kit` is connected. Drop `--scope user` to add it only to the current project.

### Codex

Add to `~/.codex/config.toml`:

```toml
[mcp_servers.pixel-kit]
url = "<pixel-kit-url>/api/mcp"
http_headers = { Authorization = "Bearer <your-token>" }
```

To keep the token out of the file, use `bearer_token_env_var = "PIXEL_KIT_TOKEN"` instead of `http_headers` and export `PIXEL_KIT_TOKEN`.

### Cursor

One click: **Add to Cursor** in Settings. By hand, add to `~/.cursor/mcp.json` (or `.cursor/mcp.json` for one project):

```json
{
  "mcpServers": {
    "pixel-kit": {
      "url": "<pixel-kit-url>/api/mcp",
      "headers": { "Authorization": "Bearer <your-token>" }
    }
  }
}
```

### VS Code (GitHub Copilot)

One click: **Add to VS Code** in Settings. From a terminal:

```sh
code --add-mcp '{"name":"pixel-kit","type":"http","url":"<pixel-kit-url>/api/mcp","headers":{"Authorization":"Bearer <your-token>"}}'
```

Then use Copilot Chat in **Agent** mode and enable the pixel-kit tools.

### Windsurf

Add to `~/.codeium/windsurf/mcp_config.json` and press refresh in the MCP panel:

```json
{
  "mcpServers": {
    "pixel-kit": {
      "serverUrl": "<pixel-kit-url>/api/mcp",
      "headers": { "Authorization": "Bearer <your-token>" }
    }
  }
}
```

### Claude Desktop

Claude Desktop's config file only starts local servers, so it reaches pixel-kit through [`mcp-remote`](https://github.com/geelen/mcp-remote) (needs Node.js). Open **Settings → Developer → Edit Config**, add this to `claude_desktop_config.json` and restart Claude:

```json
{
  "mcpServers": {
    "pixel-kit": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "<pixel-kit-url>/api/mcp",
        "--header",
        "Authorization:${AUTH_HEADER}"
      ],
      "env": { "AUTH_HEADER": "Bearer <your-token>" }
    }
  }
}
```

The token goes in `env` because some clients don't escape spaces inside `args`.

### Gemini CLI

```sh
gemini mcp add --scope user --transport http --header "Authorization: Bearer <your-token>" pixel-kit <pixel-kit-url>/api/mcp
```

Run `gemini mcp list` to check the connection.

### Any other MCP client

Point it at `<pixel-kit-url>/api/mcp` as a Streamable HTTP server and send the header `Authorization: Bearer <your-token>`.

### Sign in with OAuth (no token)

Clients that support MCP authorization (Claude, ChatGPT) only need `<pixel-kit-url>/api/mcp`. pixel-kit answers `401` with a `WWW-Authenticate` header that points to `/.well-known/oauth-protected-resource`; the client registers itself (RFC 7591), sends you to a consent screen where you pick one organization and the permissions (`mcp:read`, `mcp:edit`, `mcp:delete`), and gets a short-lived access token (1 hour) with a rotating refresh token (30 days). Without `mcp:delete` the delete tools aren't offered. Revoke a connection in Settings → Access tokens → Authorized connections. Manual tokens keep working with every permission.

## 3. What the agent can do

### Tools

| Tool                 | What it does                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| `list_organizations` | Organizations you belong to and your role in each                                                             |
| `list_projects`      | Projects of an organization, most recently updated first                                                      |
| `get_project`        | A project's pages and its current `rev`                                                                       |
| `create_project`     | New project with one empty page                                                                               |
| `rename_project`     | Changes a project's name                                                                                      |
| `delete_project`     | Deletes a project with its pages, layers and images (owners and admins; pass its exact name as `confirmName`) |
| `create_page`        | Adds a page to a project                                                                                      |
| `update_page`        | Renames a page, changes its canvas color, reorders it or switches its variable mode (`variableMode`)          |
| `delete_page`        | Deletes a page and its layers                                                                                 |
| `get_page_tree`      | Compact layer tree of a page                                                                                  |
| `get_nodes`          | Full props of the layers you ask for                                                                          |
| `apply_operations`   | Creates, updates, moves and deletes layers in one atomic batch (pass the `rev` you read as `expectedRev`)     |
| `list_variables`     | Design variables of an organization (colors, numbers, text styles) with their value per mode                  |
| `create_variable`    | New variable with a value per mode (Light, Dark)                                                              |
| `update_variable`    | Renames a variable or changes its values; bound layers in every project follow                                |
| `delete_variable`    | Deletes a variable; bound layers keep their look and show it as missing                                       |
| `list_assets`        | Images uploaded to the project's organization                                                                 |
| `search_icons`       | Icons from Lucide, Tabler, Phosphor, Material Design and more                                                 |
| `search_fonts`       | Font families available on the canvas                                                                         |
| `screenshot`         | PNG of a page or a layer, drawn like the editor's export                                                      |
| `show_design`        | Shows a page in an interactive viewer (pan, zoom, page selector) in ChatGPT; other clients get a PNG          |
| `export_code`        | React + Tailwind or HTML for a page or some layers, to copy into your repo                                    |

### Design viewer in ChatGPT

`show_design` takes a `projectId` and a `pageId`. In ChatGPT it opens a viewer in the chat with pan, zoom and a page selector; asking for changes and calling it again updates it. The viewer loads a private link that expires in 15 minutes, is never listed and doesn't publish the project. Clients without widgets get a PNG of the page, like `screenshot`. It counts as 5 calls in the rate limit.

To let another origin frame the viewer, set `EMBED_FRAME_ANCESTORS` to a comma-separated list of `https://host` or `https://*.host` origins; without it only the site itself can.

### Export to code

`export_code` turns a page, or the layers you pick, into code you can paste into a repo. `format: "react"` returns one component styled with Tailwind classes; `format: "html"` returns plain HTML with inline styles. Pass `nodeIds: null` for the whole page, or layer ids from `get_page_tree` for a section. Every layer is positioned absolutely at its canvas size, so the code looks like the design; the result lists the fonts to load and warnings (for example an image without a source). The editor has the same export: select layers (or none, for the page) and use _Copy React_ or _Copy HTML_ in the right sidebar.

### Variables

Variables are an organization's design tokens, shared by all its projects. Each one has a type (`color`, `number` or `textStyle`) and a value per mode.

```jsonc
// create_variable
{ "organizationId": "<org>", "name": "brand/lime", "type": "color",
  "values": { "Light": "#a3e635", "Dark": "#65a30d" } }

// apply_operations: bind on create and on update
{ "kind": "create", "ref": "cta", "parent": null, "index": null,
  "node": { "kind": "FRAME", "props": { "fillColor": { "var": "brand/lime" }, "borderRadius": { "var": "radius/md" } } } }
{ "kind": "update", "target": "<layer id>", "props": { "gap": { "var": "space/md" } } }
{ "kind": "update", "target": "<text id>", "props": { "textStyle": { "var": "type/title" } } }
{ "kind": "update", "target": "<layer id>", "props": { "fillColor": { "var": null } } } // unbind, keeps the color

// update_page: show the page in Dark
{ "projectId": "<project>", "pageId": "<page>", "variableMode": "Dark" }
```

- Bindable props: `fillColor`, `strokeColor` (color), `borderRadius` and the corner radii, `gap`, `padding` and the side paddings (number), `textStyle` on TEXT (sets `fontFamily`, `fontSize` and `fontWeight`).
- An unknown variable or one of the wrong type rejects the whole batch and names the operation; call `list_variables` and use its id or name.
- `get_nodes` returns `bindings` per layer (`prop`, `variableId`, `name`, `status: ok | missing`) next to the resolved values; `get_page_tree` adds a `var` column to its prop rows.
- After `update_variable`, the next read, write or `screenshot` of any project of the organization already uses the new value, and an open editor shows it within about 15 seconds.
- Viewers can list variables but get `forbidden` when they create, update or delete them.

### Prompts

- `design_page` — designs and builds a page from a brief (`projectId`, `pageId`, `brief`).
- `review_page` — reviews layout, spacing, hierarchy and layer names of a page.

### Resources

- `pixelkit://docs/design-guide` — how to lay out pages with auto layout, spacing and type.
- `pixelkit://docs/node-schema` — every layer prop with its range, its default and whether it can be bound to a variable (`bindable`).

### Limits

- 120 calls per minute per token (a `screenshot` counts as 5); over that you get `429` with `Retry-After`.
- Viewers can read but get `forbidden` on writes.
- If the project is open in the editor, it picks up the agent's changes within a few seconds.

## Watch the agent work

With the project open in the editor, you see the agent work: the canvas loads each change by itself (it checks every 1.5 s while the agent is active), the layers touched by the last call get a violet box for a few seconds, and a bar at the bottom says what the agent did.

Press **Undo what the AI did** to revert the last call in one step. It becomes a normal change in your history, so Ctrl/Cmd+Z brings the AI's version back. Undo is offered only for edits to one page, while you have no unsaved changes and nobody has saved after the agent.

## 4. Example prompts

- "List my pixel-kit projects and tell me which pages each one has."
- "In pixel-kit, create a project called _Landing_ with a desktop page and design a hero: headline, subtitle, two buttons and a product image from the assets."
- "Take a screenshot of the _Home_ page of my _Landing_ project and tell me what looks off."
- "Use the `review_page` prompt on the _Pricing_ page and fix the spacing issues you find."
- "Change every button on the _Home_ page to 8 px corner radius and Inter Semibold 14."
- "Create a `brand/lime` color variable (Light `#a3e635`, Dark `#65a30d`), bind every primary button on _Home_ to it and show me the page in Dark."
- "Add a three-column feature section below the hero with an icon, a title and a short text in each column, then screenshot it."

## Troubleshooting

- **401 Unauthorized:** the token is wrong, revoked or missing the `Bearer ` prefix.
- **405 Method not allowed:** the client tried the old SSE transport; set it to Streamable HTTP (`http`).
- **Claude Desktop can't connect to an `http://` address:** `mcp-remote` only allows plain HTTP for `localhost`. Use the `https://` address, or add `"--allow-http"` to `args` for a self-hosted instance without TLS.
- **`code --add-mcp` fails on Windows `cmd`:** the single quotes don't work there; use the **Add to VS Code** button or run it from PowerShell or Git Bash.
- **`not_found` on a project:** the token's account isn't a member of that project's organization.
