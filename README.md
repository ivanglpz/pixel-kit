# PixelKit

A web design editor, like a small Figma. Built with Next.js, React and TypeScript, with a pure-TypeScript editor core and its own canvas renderer running in a Web Worker.

|                                                  |                                                    |                                        |
| ------------------------------------------------ | -------------------------------------------------- | -------------------------------------- |
| ![Cafe Aurora](public/showcase/cafe-aurora.webp) | ![Metricly](public/showcase/metricly.webp)         | ![Stride](public/showcase/stride.webp) |
| ![Field Guide](public/showcase/field-guide.webp) | ![Violet Bloom](public/showcase/violet-bloom.webp) | ![Wander](public/showcase/wander.webp) |

## Features

- Canvas with zoom, pan, selection, auto layout and PNG export
- Layers: frames, text, images, icons and drawings, across several pages per project
- Undo / redo
- Design variables (colors, numbers, text styles) with Light and Dark modes
- Organizations with roles, invitations and a public project gallery
- Projects saved in MongoDB, image uploads with Cloudinary
- MCP server so Claude Code, Codex, Cursor, VS Code and other AI tools can read and design your projects (see [MCP.md](MCP.md))

## Getting started

Needs Node 24, pnpm 11 and a MongoDB replica set (MongoDB Atlas works out of the box).

```bash
pnpm install --ignore-scripts
pnpm dev
```

Create a `.env.local` file with at least:

```env
MONGO_URI=
JWT_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Google and GitHub sign-in turn on with `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` and `GITHUB_CLIENT_ID` + `GITHUB_CLIENT_SECRET` (callbacks `/api/auth/google/callback` and `/api/auth/github/callback`). Every variable, production builds, the ports (database, storage, analytics) and how to plug in your own provider are in **[SELF_HOSTING.md](SELF_HOSTING.md)**.

## Scripts

| Command                     | What it does                                |
| --------------------------- | ------------------------------------------- |
| `pnpm dev`                  | Development server on http://localhost:3000 |
| `pnpm build` / `pnpm start` | Production build and server                 |
| `pnpm lint`                 | ESLint with the project rules               |
| `pnpm typecheck`            | Route types and `tsc`                       |
| `pnpm test`                 | Vitest                                      |

Database and asset scripts live in [scripts/](scripts/README.md).

## Project structure

```
src/
  editor/      editor: core (pure TS), bridge, renderer (Worker), input, canvas, sidebar
  components/  shared UI
  pages/       pages and API routes (Pages Router)
  services/    client API calls
  db/          Mongoose models and data access
  mcp/         MCP server
  storage/     upload providers (Cloudinary)
  i18n/        English and Spanish messages
```

## How it works

PixelKit is one Next.js app. The browser keeps the document in a pure-TypeScript core and draws it in a Web Worker, so editing never waits for the network; changes are saved in the background through the API routes, which are the only part that talks to MongoDB and Cloudinary. AI agents use the same API through the MCP server.

```mermaid
flowchart LR
  subgraph Browser
    UI["React UI"] --> Core["Editor core<br/>pure TypeScript"]
    Core -->|scene diffs| Worker["Renderer Worker<br/>OffscreenCanvas"]
  end
  Agent["AI agent"] -->|"/api/mcp"| API
  UI -->|"autosave PATCH /changes"| API["Next.js API routes"]
  API --> DB["src/db"] --> Mongo[("MongoDB")]
  DB --> Storage["src/storage"] --> Cloudinary[("Cloudinary")]
  API --> OAuth["Google / GitHub sign-in"]
```

[ARCHITECTURE.md](ARCHITECTURE.md) goes deeper, with diagrams for the modules, the data flow, the data model, the life of a project (autosave, thumbnails, export, share, remix, guest mode), sign-in and the MCP server.

## License

Apache 2.0. See [LICENSE.md](LICENSE.md).
