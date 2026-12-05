# Architecture

PixelKit is one Next.js app: the pages, the API routes, the editor and the MCP server ship together and share the same TypeScript code. This document explains how that app is put together, how data moves through it and what happens to a project from the moment it opens until it is saved, shared or exported.

Every name in the diagrams is a real file or function in `src/`, so you can jump from a box straight to the code.

- [1. The big picture](#1-the-big-picture)
- [2. Modules and who depends on whom](#2-modules-and-who-depends-on-whom)
- [3. How data flows](#3-how-data-flows)
- [4. Data model](#4-data-model)
- [5. Life of a project](#5-life-of-a-project)
- [6. Sign in with Google or GitHub](#6-sign-in-with-google-or-github)
- [7. MCP: AI agents editing a project](#7-mcp-ai-agents-editing-a-project)
- [8. Editor internals](#8-editor-internals)
- [9. Rules the lint enforces](#9-rules-the-lint-enforces)
- [10. Choosing adapters at startup](#10-choosing-adapters-at-startup)
- [11. Data migrations](#11-data-migrations)

---

## 1. The big picture

```mermaid
flowchart LR
  subgraph Browser
    UI["React pages and components"]
    Editor["Editor: core + bridge"]
    Worker["Renderer Worker<br/>OffscreenCanvas"]
    IDB[("IndexedDB<br/>guest project")]
  end

  Agent["AI agent<br/>Claude Code, Cursor, ..."]

  subgraph Next["Next.js app (one deploy)"]
    Pages["Pages<br/>src/pages"]
    API["API routes<br/>src/pages/api"]
    MCP["MCP server<br/>src/mcp"]
    DB["Data access<br/>src/db"]
    Storage["Storage providers<br/>src/storage"]
    Raster["Server renderer<br/>editor/renderer/server"]
  end

  Mongo[("MongoDB")]
  Cloudinary[("Cloudinary")]
  OAuth["Google / GitHub OAuth"]
  Analytics["PostHog / GA"]

  UI --> Editor --> Worker
  UI -->|axios + TanStack Query| API
  UI -.-> IDB
  UI -.-> Analytics
  Pages --> DB
  Agent -->|"POST /api/mcp"| API
  API --> MCP
  API --> DB
  MCP --> DB
  MCP --> Raster
  DB --> Mongo
  DB --> Storage --> Cloudinary
  API --> OAuth
  API -.-> Analytics
```

**What to look at:** everything inside the middle box is one deploy. The browser talks to it over HTTP (`/api/*`), AI agents talk to it through `/api/mcp`, and only `src/db` and `src/storage` talk to the outside services (MongoDB and Cloudinary). Analytics is optional and only sends anything when its keys are set. The editor never waits for the network to draw: it renders from its own in-memory document and saves in the background.

---

## 2. Modules and who depends on whom

```mermaid
flowchart TD
  pages["src/pages<br/>routes, SSR, API routes"]
  components["src/components<br/>app UI and ui/ primitives"]
  hooks["src/hooks<br/>shared hooks"]
  services["src/services<br/>axios calls to /api"]
  stores["src/stores<br/>generic store factories"]
  utils["src/domain · src/config · src/utils<br/>pure rules, routes, helpers"]

  subgraph features["src/features/&lt;feature&gt;"]
    findex["index.ts<br/>public API"]
    fcomp["components"]
    fhooks["hooks"]
    fservices["services"]
  end

  subgraph editor["src/editor"]
    ecomp["app-bar / toolbar / canvas / sidebar / pickers / guest"]
    ehooks["hooks<br/>project/, variables/, list/"]
    bridge["bridge<br/>useCoreSelector, useDispatch"]
    input["input<br/>pointer and keyboard"]
    core["core<br/>pure TypeScript"]
    renderer["renderer<br/>Worker + server raster"]
  end

  api["src/pages/api"]
  mcp["src/mcp"]
  db["src/db<br/>data access + middleware"]
  schemas["src/db/adapters/mongo/schemas<br/>Mongoose models"]
  storage["src/storage"]

  pages --> components
  pages --> findex
  ecomp --> findex
  findex --> fcomp
  fcomp --> fhooks
  fhooks --> fservices
  fservices -->|HTTP| api
  pages --> ecomp
  components --> hooks
  ecomp --> ehooks
  ecomp --> bridge
  hooks --> services
  ehooks --> services
  findex --> stores
  bridge --> core
  input --> core
  renderer --> core
  services -->|HTTP| api
  api --> db
  api --> mcp
  mcp --> db
  mcp --> core
  mcp --> renderer
  db --> schemas
  db --> storage
  db --> utils
```

**What to look at:** arrows only go down. The editor `core` is at the bottom of the client side and imports nothing from React, the DOM or the renderer, which is why the MCP server can reuse it on the server. Features come in two layers: base features (`account`, `organizations`, `projects`, `assets`, `variables`) are used by the editor and by the screens, and screen features (`dashboard`, `asset-library`, `members`, `public-gallery`, `marketing`) mount them. A base feature never imports a screen feature or `src/pages`, the editor never imports a screen feature, and shared code (`src/components`, `src/hooks`, `src/utils`, `src/lib`, `src/config`) never imports a feature, the editor, `src/services`, `src/db` or `src/mcp` (the lint checks all three; `src/hooks/useProjects.ts` is the one exception until it moves to `projects`). `src/domain` sits under the features and over the editor core: it may read only the pure document model (`@/editor/document`, `@/editor/variables`). The editor reaches `account` (`useUser`, `ProfileAvatar`, settings) through its index, so `account` never imports `@/editor/projects` (the lint checks it); from the editor it reads only `@/editor/sessions` (clear open editors), `@/editor/document` (`isRecord`) and the shortcut constants in `@/editor/ui`. Base features may still read the pure document model from `src/editor` (`document`, `variables`) and `projects` reads `useTabs`: that model belongs to the engine core and stays there. `src/config` (routes, seo, services) builds on `src/domain`, never the other way (the lint checks it). On the server side, API routes are thin: they check auth, validate input and call a function in `src/db`. `src/db/adapters/mongo/schemas` is the only place that defines Mongoose models, and `src/storage/providers` is the only place that imports the Cloudinary SDK.

| Folder                                       | What lives there                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/pages`                                  | Pages Router routes (`/app`, `/app/project/[id]`, `/guest`, `/project/[id]`, `/o/[slug]`, docs) and API routes under `src/pages/api`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/components`                             | Generic components with no domain words (`LocaleSwitcher`, `PixelKitLogo`, `seo`…); Radix-based primitives in `src/components/ui`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/domain`                                 | Pure types and rules that the client, the API and `src/db` share: permissions, organizations, invitations, members, assets, variables, OAuth and account linking, remix, guest import, public projects, ids, and the client DTOs (`types.ts`: `IUser`, `IProject`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `src/config`                                 | One owner per app setting: `routes.ts` (every `build*Href` and route reader), `docs.ts` (docs paths and tutorial slugs), `seo.ts` (site URL, OG cards, JSON-LD, sitemap) and `services.ts` (which database, storage, analytics and auth adapters run, from env)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/utils`, `src/lib`                       | Generic helpers (`format-bytes`, `initials`, `past-date`, `report-error`…) and the server-only HTTP helpers that move to `src/server` (`cache-control`, `server-timing`, `parse-form`, `rateLimit`, `sanitize`, `ogCard`); `src/lib` holds `cn()` and the store factories                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/features/<feature>`                     | One folder per app feature with `components`, `hooks`, `services`, `stores`, `utils` and an `index.ts` that is its only entry from outside. Base features: `account` (current user, profile, connected accounts, login buttons, settings dialog, access tokens, `ProfileAvatar`), `organizations` (list, role, membership, create, visibility, settings, last organization), `projects` (create, duplicate, delete, remix and `RemixButton`), `assets` (asset data layer: service, upload queue, query keys, list and usage rules, delete dialog), `variables` (organization variables service and hooks). Screen features: `dashboard` (home and projects pages, organization switcher, list rules and preferences), `asset-library` (organization assets page), `members`, `public-gallery` (`/o/[slug]`), `marketing` (landing, docs, legal pages and the login hero) |
| `src/hooks`                                  | The organization project list (`useProjects`, shared by the editor, assets and dashboard) and generic hooks (`useStore`, `useSessionState`…)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/services`                               | The axios instance (`src/services/axios.ts`) and the project list call                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/stores`                                 | Generic store factories (`recent-list.ts`); feature state lives in each feature's `stores/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/editor/core`                            | Document, commands, reducer, history, layout, interaction, scene, serializer, agent planning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/editor/bridge`                          | The only door between React and the core: session registry, selectors, dispatch                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/editor/input`                           | DOM events turned into core interaction calls                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/editor/renderer`                        | Worker renderer, export, thumbnails; `renderer/server` rasterizes on the server (MCP screenshots, OG cards)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/editor/canvas`, `sidebar`, `components` | Editor UI built on the bridge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/editor/app-bar`, `toolbar`              | Top bar with the project tabs (`app-bar/tabs.ts`, `useTabs`) and the tool bar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/editor/pickers`                         | Font and icon pickers with their recents stores and hooks, and the shared `FilterChips`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/editor/hooks`                           | `project/` (load, session, autosave, save, thumbnail, rename, visibility), `variables/`, `list/` (virtual grid and rows)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/editor/guest`                           | Guest mode: local save to IndexedDB and import after sign-in (`components`, `hooks`, `stores`, `utils`, `services`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/db`                                     | Data access functions, auth middleware (`middleware/auth.ts`, `middleware/accessToken.ts`), OAuth                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/storage`                                | Upload providers behind one interface (`types.ts`, `registry.ts`, `providers/cloudinary.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/mcp`                                    | MCP server, tools, resources and the agent edit pipeline                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/i18n`                                   | English and Spanish messages (next-intl)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

---

## 3. How data flows

There are two loops that never block each other: the **server loop** (TanStack Query, HTTP, MongoDB) and the **editor loop** (core, bridge, Worker).

### Server data

```mermaid
flowchart LR
  Comp["Component"] --> Hook["useProject<br/>editor/hooks/project/useProject.ts"]
  Hook --> Query["TanStack Query cache"]
  Query --> Service["fetchProjectPages<br/>editor/services/project-document.ts"]
  Service -->|"GET /api/projects/:id/pages"| Route["api/projects/[id]/pages"]
  Route --> Auth["withAuth<br/>db/middleware/auth.ts"]
  Auth --> Data["findProjectPageRows<br/>db/projectPages.ts"]
  Data --> Model["Mongoose models<br/>db/adapters/mongo/schemas"]
  Model --> Mongo[("MongoDB")]
```

**What to look at:** server data only lives in TanStack Query. A component never calls axios directly; it uses a hook, the hook uses a service, the service calls an API route. `withAuth` reads the session cookie and connects to the database before the handler runs. Mutations invalidate the query keys they touch, so lists and details refresh on their own.

### Editor loop

```mermaid
flowchart LR
  React["React UI<br/>sidebar, canvas"] -->|"useDispatch()"| Dispatch["EditorCore.dispatch<br/>core/session.ts"]
  Input["input<br/>pointer, keys"] --> Dispatch
  Dispatch --> Reducer["reducer + history<br/>core/reducer.ts, core/history.ts"]
  Reducer --> Snapshot["snapshot<br/>doc, selection, interaction, viewport"]
  Snapshot -->|"useCoreSelector()"| React
  Snapshot --> Connect["connectCore<br/>renderer/connect-core.ts"]
  Connect --> Scene["buildScene + diffScene<br/>core/scene.ts"]
  Scene --> Client["client.applyDiff<br/>renderer/client.ts"]
  Client -->|"postMessage kind: diff"| Worker["Worker<br/>renderer/transport.ts"]
  Worker --> Canvas["OffscreenCanvas tiles"]
```

**What to look at:** React reads the core through `useCoreSelector` (built on `useSyncExternalStore`) and writes only through `dispatch`. The renderer does not go through React at all: `connectCore` subscribes to the core, builds the scene, computes the smallest diff and posts it to the Worker. That is why dragging, panning and zooming never re-render components. The messages the Worker understands (`init`, `resize`, `diff`, `viewport`, `overlay`, `export`, ...) are typed in `renderer/protocol.ts`.

---

## 4. Data model

```mermaid
erDiagram
  USERS ||--o{ ORGANIZATIONS : "member of"
  ORGANIZATIONS ||--o{ PROJECTS : owns
  USERS ||--o{ PROJECTS : creates
  PROJECTS ||--o{ PAGES : has
  PAGES ||--o{ NODES : contains
  PROJECTS ||--o{ ASSETS : uses
  ORGANIZATIONS ||--o{ ASSETS : stores
  ORGANIZATIONS ||--o{ VARIABLECOLLECTIONS : defines
  ORGANIZATIONS ||--o{ ORGANIZATIONINVITATIONS : sends
  USERS ||--o{ ACCESSTOKENS : owns
  USERS ||--o{ USERNOTIFICATIONS : receives

  USERS {
    ObjectId _id
    string email
    string fullName
    string photoUrl
    array oauthAccounts "provider, providerUserId, email"
  }
  ORGANIZATIONS {
    ObjectId _id
    string name
    string slug
    boolean isPublic
    array members "user, role"
  }
  PROJECTS {
    ObjectId _id
    string name
    ObjectId organization
    ObjectId createdBy
    number rev
    string lastChangeId
    boolean isPublic
    string previewUrl
    string guestImportId
  }
  PAGES {
    ObjectId projectId
    string pageId
    string name
    number order
    array rootIds
    object viewport
  }
  NODES {
    ObjectId projectId
    string pageId
    string nodeId
    string kind
    string parentId
    array children
    object props
  }
  ASSETS {
    ObjectId organizationId
    ObjectId projectId
    ObjectId uploadedBy
    string purpose
    string provider
    string storageKey
    string url
  }
  VARIABLECOLLECTIONS {
    ObjectId organizationId
    string collectionId
    array modes
    array variables
    number rev
  }
  ORGANIZATIONINVITATIONS {
    ObjectId organization
    string email
    string role
    string status
    date expiresAt
  }
  ACCESSTOKENS {
    ObjectId userId
    string hash
    string prefix
    date revokedAt
    number windowCount
  }
  USERNOTIFICATIONS {
    ObjectId user
    string type
    string message
    boolean read
  }
```

**What to look at:** a project is not one big JSON blob. It is split into `projects` (metadata and the `rev` counter), `pages` and one row per `nodes` entry, so a save writes only the nodes that changed. A node points to its parent with `parentId` and lists its `children` in order; `props` holds the shape data. `rev` and `lastChangeId` on the project make saves safe when two tabs edit the same project. Each asset remembers which `provider` stored it, so deletes and URLs go back to the right place. The models are in `src/db/adapters/mongo/schemas`.

---

## 5. Life of a project

### Open, edit, autosave

```mermaid
sequenceDiagram
  actor U as User
  participant P as Editor page
  participant Q as useProject
  participant API as /api/projects/:id
  participant DB as src/db
  participant C as EditorCore
  participant S as useAutosave

  U->>P: open /app/project/:id
  P->>Q: useProject(projectId)
  Q->>API: GET /pages
  API->>DB: findProjectPageRows
  DB-->>Q: pages, nodes, rev
  Q-->>C: load document into a session
  U->>C: edit (dispatch, undo, redo)
  C-->>S: doc topic changed
  Note over S: waits 3 s without commits,<br/>then runs in requestIdleCallback
  S->>API: PATCH /changes { baseRev, ops[] }
  API->>DB: applyProjectChanges (transaction on rev)
  alt rev matches
    DB-->>S: new rev
  else someone saved first
    DB-->>S: 409 conflict
    Note over S: saving pauses and ExternalChangeDialog<br/>tells the user the project changed elsewhere
  end
```

**What to look at:** the user never waits for a save. Every edit goes into the core first and is drawn immediately; `useAutosave` (`editor/hooks/project/useAutosave.ts`) waits 3 seconds without new commits and sends only the operations since the last save through `useSaveChanges` and `saveProjectChanges`. On the server, `applyProjectChanges` (`db/projectDocument.ts`) runs a `bulkWrite` inside a transaction that only succeeds if `baseRev` still matches, so two tabs can never overwrite each other silently.

### Thumbnail, export, share, remix

```mermaid
sequenceDiagram
  actor U as User
  participant E as Editor
  participant W as Renderer Worker
  participant API as /api
  participant DB as src/db
  participant ST as src/storage

  Note over E,W: Thumbnail (ThumbnailSync, useSaveThumbnail)
  E->>W: rasterize current page
  W-->>E: PNG blob
  E->>API: POST /projects/preview
  API->>DB: saveProjectThumbnail
  DB->>ST: upload image
  E->>API: update project previewUrl

  Note over E,W: Export (useExportSelection)
  U->>E: export selection
  E->>W: postMessage kind: export
  W-->>E: export-done with PNG
  E-->>U: download file

  Note over U,DB: Share and remix
  U->>API: open /project/:id (public page)
  API->>DB: findPublicProjectShare
  U->>API: POST /projects/remix (useRemixProject)
  API->>DB: remixPublicProject copies pages and nodes
  DB-->>U: new project in the user's organization
```

**What to look at:** thumbnails and exports use the same renderer as the canvas, so what you see is what you get. The thumbnail is uploaded apart from the autosave and only logs on failure. A public project page is rendered on the server with `findPublicProjectShare`; remixing copies its pages and nodes into a new project the user owns.

### Guest mode

```mermaid
sequenceDiagram
  actor U as Guest
  participant G as /guest
  participant L as useGuestLocalSave
  participant I as IndexedDB
  participant Imp as /app/guest-import
  participant API as POST /api/projects/import
  participant DB as importGuestProject

  U->>G: design without an account
  G->>L: document changes
  L->>I: save project locally
  U->>Imp: sign in, then import
  Imp->>I: read guest project
  Imp->>API: importGuestProject (editor/guest/services/guest-projects.ts)
  API->>DB: create project, pages, nodes
  Note over DB: guestImportId makes the import idempotent
  DB-->>U: open the new project
```

**What to look at:** a guest never touches the server while designing; the project lives in IndexedDB (`editor/guest/hooks/useGuestLocalSave.ts`). After signing in, `useImportGuestProject` sends it once to `db/projectImport.ts`, and the unique `guestImportId` makes a retried import return the same project instead of a duplicate.

---

## 6. Sign in with Google or GitHub

```mermaid
sequenceDiagram
  actor U as User
  participant App as PixelKit
  participant Start as GET /api/auth/:provider
  participant P as Google / GitHub
  participant CB as GET /api/auth/:provider/callback
  participant DB as users collection

  U->>App: click Continue with Google
  App->>Start: startOAuthHandler
  Start-->>U: set oauthState cookie, redirect (buildAuthorizeUrl)
  U->>P: approve
  P-->>CB: code + state
  CB->>CB: finishOAuthHandler checks state cookie
  CB->>P: exchange code, read identity (email, name, photo)
  CB->>DB: findAccountMatch by provider id and by email
  CB->>CB: decideOAuthAccount
  alt new email
    CB->>DB: createAccount
  else same email, new provider
    CB->>DB: linkOAuthAccount
  else provider already linked
    CB->>DB: fillOAuthAccountEmail
  end
  CB-->>U: set accessToken cookie, redirect to the app
```

**What to look at:** there is no password sign-in; Google and GitHub are the only ways in, and each turns on only when its client id and secret are set (`readOAuthConfig` in `domain/oauth.ts`). Accounts are matched by provider id first and by email second, so signing in with GitHub after Google with the same email lands in the same account (`decideOAuthAccount`). A signed-in user can also connect a second provider from settings (`/api/auth/:provider/connect`, `decideOAuthConnect` in `domain/account-linking.ts`). The session is a signed `accessToken` cookie that `withAuth` reads on every API call. The code is in `db/oauth.ts`, `db/userAccount.ts` and the users repository (`db/adapters/mongo/users.ts`); the client side (login buttons, settings, `useUser`, `useAccount`, access tokens) is the `account` feature (`src/features/account`).

---

## 7. MCP: AI agents editing a project

```mermaid
sequenceDiagram
  participant A as AI agent
  participant R as /api/mcp
  participant T as withAccessToken
  participant S as MCP server
  participant E as runAgentEdit
  participant Core as editor/core/agent
  participant DB as src/db
  participant Ras as rasterizePage

  A->>R: JSON-RPC with Bearer token
  R->>T: check token, rate limit by call cost
  T->>S: handleMcpRequest, createMcpServer
  S->>S: tools/index.ts picks the tool
  alt apply_operations
    S->>E: operations + expectedRev
    E->>Core: planAgentEdit, toCommands
    Core-->>E: commands run on a server-side core
    E->>DB: commitAgentEdit (same rev check as autosave)
    DB-->>A: new rev
  else screenshot
    S->>Ras: rasterizePage (renderer/server)
    Ras-->>A: PNG
  else read tools
    S->>DB: projects, pages, nodes, variables, assets
    DB-->>A: JSON
  end
```

**What to look at:** agents do not get a separate backend. `/api/mcp` (`pages/api/mcp.ts`) checks a personal access token with `withAccessToken` (`db/middleware/accessToken.ts`), then the tools in `src/mcp/tools` run the same editor core the browser uses (`planAgentEdit`, `toCommands`) and save through `commitAgentEdit` with the same `rev` check as the autosave. Screenshots are drawn on the server by `renderer/server/rasterize-page.ts`, the same drawing code as the editor export. Setup for each AI tool is in [MCP.md](MCP.md).

---

## 8. Editor internals

### Core

`src/editor/core` is pure TypeScript: no `react`, no DOM, no renderer imports. One `EditorCore` per open project holds the snapshot (document, history, selection, tool, interaction) and notifies by topic (`doc`, `selection`, `interaction`, `viewport`).

- **Document:** pages with a recursive node tree (`FRAME`, `TEXT`, `IMAGE`, `ICON`, `DRAW`). Every change is a command (`dispatch` or `transaction`) run by a pure reducer; an invalid command is rejected with a reason.
- **Undo / redo:** history stores immutable patches per step. Replaying a step writes it back; nothing is mutated and there is no partial rollback.
- **Layout:** auto-layout runs in the core (`core/layout`) in the same transaction as the command, so children are placed in the same frame as their parent.
- **Interaction:** pointer, keyboard, transform and text-edit logic is a controller in `core/interaction` fed by `src/editor/input`; React never decides what a drag means.
- **Scene:** `buildScene` derives `RenderNode`s (world matrices, mirrors, visibility) from the document; `diffScene` produces the minimum upserts and removes.
- **Fonts:** the font catalog lives in `core/fonts` (generated by `scripts/sync-fonts.ts` from Fontsource into `public/fonts/<id>/<id>-<weight>.ttf`); a family and weight become a file only through `resolveFontFace`, loaded by `renderer/fonts.ts` (client and Worker) or `renderer/server/fonts.ts` (server).
- **Serialization:** `schemaVersion` in the JSON; validators are written by hand and drop unreadable nodes instead of failing the whole project.

### Bridge

`src/editor/bridge` is the only layer where React reads or writes the core. `useCoreSelector(topics, select)` is `useSyncExternalStore` over primitives or snapshot references, so a pointer move or pan never renders React. Sessions live in a registry (`bridge/registry.ts`, up to `MAX_LIVE_SESSIONS` live projects, the rest suspended as JSON), keyed by project id.

### Renderer

`src/editor/renderer` only reads the scene. `connectCore` sends scene diffs and overlay state to a client that posts them to a Worker, where `OffscreenCanvas` draws tiles within an 8 ms frame budget. Images and fonts load inside the Worker; icons are rasterized on the main thread and transferred as bitmaps. If a Worker or `OffscreenCanvas` is not available, the same host runs inline on the main thread. If the Worker dies, the client recreates it and gives up after 3 crashes in a minute.

- **Export:** `rasterize` waits until the images and fonts of the exported subtree are ready (30 s cap), then draws at the requested `pixelRatio`. PNG export is one file per selected shape.
- **Thumbnail:** rendered by the same renderer and uploaded by `ThumbnailSync`, apart from the autosave.
- **Hot files (`*.hot.ts`):** files that run on every frame are named `<name>.hot.ts` (`draw/paint.hot.ts`, `draw/path.hot.ts`, `draw/frame.hot.ts`). Inside their functions there is no allocation: buffers and constants are preallocated at module level and reused, so a frame never creates garbage.

### Persistence

- **Autosave:** subscribes to the `doc` topic, waits 3 s without commits and runs in `requestIdleCallback`. It sends the core's diff as `PATCH /api/projects/:id/changes { baseRev, ops[] }`, in order, with a content hash as `changeId`. A `rev` mismatch answers 409 and pauses saving.
- **MongoDB:** `projects` (with `rev`), `pages` and `nodes` collections; each op is a `bulkWrite` inside a transaction conditioned on `rev`, which is why MongoDB has to run as a replica set. Every project is stored as `storage: "nodes"`; the legacy `data` field is only touched by `scripts/`.
- **Uploads:** `STORAGE_PROVIDER` picks where new uploads (images, thumbnails, avatars) go. It is optional and defaults to `cloudinary`, the only provider today; an unknown value fails loudly. Each asset keeps its own `provider`, so deletes and URLs go to the provider that stored it.

### App state

Server data lives in TanStack Query (`useUser`, `useProject`, ...). The only client state outside the editor is small and local: open tabs (`src/editor/app-bar/tabs.ts`), the guest project (`src/editor/guest/stores`), recent fonts and icons (`src/editor/pickers`), the left sidebar (`src/editor/sidebar/left/left-sidebar-store.ts`), dashboard preferences (`src/features/dashboard/stores/dashboard-prefs.ts`), the last organization (`src/features/organizations/stores/last-organization.ts`) and asset uploads (`src/features/assets/stores/asset-uploads.ts`). Every store is built from the same two pieces: `createListeners` (`src/lib/store.ts`) for subscribe and notify, and `createLocalStorageCell` (`src/lib/local-storage-cell.ts`) when the value lives in `localStorage` (snapshot cached by the raw string, `storage` events from other tabs, save errors reported). Components read any store with `useStore` (`src/hooks/useStore.ts`); `pixel-kit/store-through-factory` rejects `useSyncExternalStore` anywhere else except `src/editor/bridge`. There is no Jotai and no Konva.

### Non-goals

- Real-time collaboration (two tabs are kept safe by `rev`, not merged live)
- CRDT or OT
- Document state outside the core (no atoms, no React state)

---

## 9. Rules the lint enforces

The boundaries above are checked by ESLint, not by convention (`eslint.config.mjs`, rules in `eslint/pixel-kit/`):

| Rule                                           | What it keeps true                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pixel-kit/import-boundaries`                  | The core imports nothing outside `src/editor/core`; all editor UI (every `src/editor` folder except `core`, `bridge`, `renderer`, `input`, `icon-catalogs`, `public`, `utils`, `constants` and the guest `utils`/`hooks`) imports the core only as types and goes through the bridge; a zone whose `files` matches no file in the repo is itself an error, so a folder move cannot silently drop a boundary; the asset and variable models are used only through `src/db/assets.ts` and `src/db/variables.ts`; only `src/storage/providers` imports the Cloudinary SDK, and client code never imports `src/storage` |
| `pixel-kit/feature-public-api`                 | Code outside `src/features/<a>` imports that feature only through `@/features/<a>` (its `index.ts`), never a file inside it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `pixel-kit/feature-folders`                    | A file in `src/features/<a>` lives in `components`, `hooks`, `services`, `stores` or `utils`, or is `index.ts`, `types.ts` or `constants.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `import-boundaries` (services only from hooks) | Outside `hooks/`, `services/`, `stores/` and `use*.ts` files, nothing imports a `services/` module except for types                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `import-boundaries` (shared stays shared)      | `src/components`, `src/hooks` (except `useProjects.ts`), `src/utils`, `src/lib` and `src/config` never import `src/features`, `src/editor`, `src/services`, `src/server`, `src/db` or `src/mcp`; `src/domain` follows the same rule but may read `@/editor/document` and `@/editor/variables`                                                                                                                                                                                                                                                                                                                       |
| `import-boundaries` (layers)                   | Base features (`account`, `organizations`, `projects`, `assets`, `variables`) never import screen features (`dashboard`, `asset-library`, `members`, `public-gallery`, `marketing`) or `src/pages`, `src/editor` never imports a screen feature, and `account` never imports `@/editor/projects` (cycle through `useTabs`)                                                                                                                                                                                                                                                                                          |
| `pixel-kit/no-alloc-in-hot`                    | Nothing allocates inside `*.hot.ts` frame functions                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `pixel-kit/fonts-through-catalog`              | Font files are only resolved through the core font catalog                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `pixel-kit/no-literal-ui-text`                 | UI text goes through next-intl, in English and Spanish                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `pixel-kit/no-comments`                        | Intent lives in names and types, not in comments                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `no-restricted-syntax` on `data`               | The app never reads the legacy project `data` field                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `pixel-kit/env-only-in-config`                 | Service variables (`MONGO_URI`, `CLOUDINARY_*`, `NEXT_PUBLIC_POSTHOG_*`, OAuth client ids…) are read only in `src/config/services.ts`; everything else asks the resolvers or passes `readServiceEnv()` to an adapter's pure config reader                                                                                                                                                                                                                                                                                                                                                                           |

---

## 10. Choosing adapters at startup

```mermaid
flowchart TD
  Boot[next start] --> Reg["register() in src/instrumentation.ts"]
  Reg --> Build{NEXT_PHASE is the build?}
  Build -->|yes| Skip[skip]
  Build -->|no| Resolve["resolveServices(readServiceEnv())"]
  Resolve --> Each[for database, storage, analytics, auth]
  Each --> Partial{a group is half set?}
  Partial -->|yes| Invalid[invalid]
  Partial -->|no| Forced{*_PROVIDER set?}
  Forced -->|yes| Known{known id with its variables?}
  Known -->|no| Invalid
  Known -->|yes| Ok[ok]
  Forced -->|no| Detect{how many complete groups?}
  Detect -->|two or more| Invalid
  Detect -->|one| Ok
  Detect -->|"none (database, storage)"| Invalid
  Detect -->|"none (analytics)"| Ok
  Invalid --> Throw[throw: the app does not start, every message listed]
  Ok --> Log["console.info: [pixel-kit] database: mongo (detected MONGO_URI)"]
```

**What to look at:** the adapter is picked from the variables that are set, and a `*_PROVIDER` variable (`DATABASE_PROVIDER`, `STORAGE_PROVIDER`, `NEXT_PUBLIC_ANALYTICS_PROVIDER`) only forces a choice. The rules live in one pure function, `resolveServices` (`src/config/services.ts:377`), built on `resolveSingle` (`:168`) for database and storage, `resolveAnalytics` (`:326`), which allows several providers at once and stays off outside production, and `resolveAuth` (`:346`), which needs `JWT_SECRET` and at least one complete Google or GitHub pair. The variable groups are the tables at `:70`, `:75` and `:83`. `register()` (`src/instrumentation.ts`) runs it once when the server starts and throws when anything is invalid, so a half-set config fails at boot instead of on the first request; otherwise it logs one line per service with variable names, never values. The same resolution picks the adapter at runtime in `getDatabase` (`src/db/ports/database.ts:7`) and `getActiveStorageProvider` (`src/storage/registry.ts:18`), and the browser reads the public analytics variables through `PUBLIC_ANALYTICS_ENV` (`:101`). Each adapter reads its own variables in a pure `read<Id>Config(env)` inside its config file (`src/db/adapters/mongo/config.ts`, `src/storage/providers/cloudinary.config.ts`, `src/analytics/adapters/posthog.config.ts` and `ga4.config.ts`); `pixel-kit/env-only-in-config` flags any other read of a service variable, from `process.env` or from a `ServiceEnv`. The repo ships only the adapters production uses (mongo, cloudinary, posthog and ga4) and has no default: without `MONGO_URI` or the Cloudinary credentials the app does not start, and the message points to [SELF_HOSTING.md](SELF_HOSTING.md), which explains how to write and register an adapter for another provider.

---

## 11. Data migrations

```mermaid
flowchart TD
  Cmd["pnpm migrate<br/>scripts/migrate.ts"] --> Run
  Boot["server start<br/>register() in src/instrumentation.ts"] --> Mode{MIGRATE_ON_START<br/>off?}
  Mode -->|no| Run["migrateDatabase()<br/>src/db/migrate.ts"]
  Mode -->|yes| Skip[skip]
  Run --> Lock{"store.acquireLock"}
  Lock -->|held by another| Locked[skip: another process is migrating]
  Lock -->|got it| Pending["store.listApplied, keep the ones not applied<br/>sorted by name"]
  Pending --> Up["migration.up(context), then store.recordApplied"]
  Up --> Next{another pending?}
  Next -->|yes| Up
  Next -->|no| Release[store.releaseLock]
  Up -->|throws| Stop[stop, keep what was applied, release the lock]
```

**What to look at:** a migration fills or adds data that the code now expects, for example the slugs of projects that were created before friendly URLs. The runner (`runMigrations`, `src/db/migrations/runner.ts`) is pure: it knows nothing about Mongo or Vercel and talks to the history only through the `MigrationStore` port (`src/db/ports/migration-store.ts`: `listApplied`, `recordApplied`, `acquireLock`, `releaseLock`). The reference adapter is `MONGO_MIGRATION_STORE` (`src/db/adapters/mongo/migrationStore.ts`), which keeps the history in the `_migrations` collection (one document per applied migration, plus one `__lock__` document with an owner and an expiry, so a crashed process never blocks the next run for more than ten minutes). Someone self-hosting with another database writes one adapter for that port and returns it from `getMigrationStore` (`src/db/ports/database.ts`); the migrations themselves use only the `Database` repositories, so they run on any adapter. Each database keeps its own history, so develop and production each apply every migration once.

**How to run it:** `pnpm migrate` (reads `.env.local` when it exists, and the real environment otherwise) connects with `MONGO_URI`, applies what is pending and exits with code 1 if one fails. The server runs the same function when it starts, on Vercel and on a self-hosted `next start`, unless `MIGRATE_ON_START` is `false`, `0`, `off` or `no`. A failure at startup is logged and the server keeps going, because code never depends on a migration having run (see the rules below). To run them as part of a build instead, set the build command to `pnpm migrate && pnpm build` and `MIGRATE_ON_START=false`.

**How to write one:**

1. Create `src/db/migrations/YYYYMMDDHHmm-short-name.ts` (the date is when you write it; names are sorted, so a later date runs later) that exports `migration: Migration<MigrationContext>` with the same `name` as the file and an `up({ db })`.
2. Add it to `MIGRATIONS` in `src/db/migrations/registry.ts`. `registry.test.ts` fails when a file and the list disagree.
3. Write `up` so that running it twice does the same as running it once, and so that it only adds or fills data, never deletes or overwrites. Use the repositories in `db` (for example `listWithoutSlug` and `ensureSlug`), not the driver.
4. Keep it backward compatible: the previous release must still work against data that is already migrated, and the new code must still work before the migration runs. That is why `ensureSlug` also runs when a project or organization without a slug is read (`src/db/lazySlugs.ts`); the first migration, `202612041200-backfill-share-slugs`, only does it ahead of time for every one.
5. Add a test next to it with a fake `db`, like `202612041200-backfill-share-slugs.test.ts`. The runner's order, repeat and lock behavior is tested in `runner.test.ts`.
6. A migration that failed is not recorded, so fix it and run again; the ones before it stay applied.
