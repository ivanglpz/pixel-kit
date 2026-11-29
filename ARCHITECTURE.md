# Architecture Documentation

## Purpose

This document describes the internal architecture of the PixelKit project.  
It is intended for engineers reviewing the system to understand how complexity is managed, how responsibilities are separated, and how editor behavior remains deterministic and scalable.

---

## Architectural Goals

- Support a Figma-like editor with high interaction complexity
- Maintain deterministic behavior (especially undo/redo)
- Keep the editor core independent from React, the DOM and the renderer
- Allow incremental feature growth without architectural rewrites
- Keep frontend and backend loosely coupled

---

## High-Level Architecture

PixelKit follows a **modular layered architecture** with clear domain boundaries.

```
Application
│
├─ UI Layer (React, src/editor/sidebar, components, canvas)
│  └─ Reads the core through the bridge; never holds document state
│
├─ Bridge (src/editor/bridge)
│  └─ The only place where React touches the core: sessions, selectors, actions
│
├─ Core (src/editor/core, pure TypeScript)
│  └─ Document, commands, history, layout, interaction, scene, serializer
│
├─ Renderer (src/editor/renderer, runs in a Worker)
│  └─ Draws RenderNode diffs on OffscreenCanvas; export and thumbnail
│
├─ Input (src/editor/input)
│  └─ DOM events -> core interaction controller
│
├─ Service Layer
│  └─ Domain services (projects, uploads, organizations)
│
├─ API Layer
│  └─ Next.js API routes
│
└─ Infrastructure Layer
   ├─ MongoDB (projects, pages, nodes)
   ├─ Cloudinary
   └─ OpenAI
```

---

## Editor Core

`src/editor/core` is pure TypeScript: no `react`, no DOM, no renderer imports. One `EditorCore` per open project holds the snapshot (document, history, selection, tool, interaction) and notifies by topic (`doc`, `selection`, `interaction`, `viewport`).

- **Document:** pages with a recursive node tree (`FRAME`, `TEXT`, `IMAGE`, `ICON`, `DRAW`). Every change is a command (`dispatch` or `transaction`) run by a pure reducer; an invalid command is rejected with a reason.
- **Undo / redo:** history stores immutable patches per step. Replaying a step writes it back; nothing is mutated and there is no partial rollback.
- **Layout:** auto-layout runs in the core (`core/layout`) in the same transaction as the command, so children are placed in the same frame as their parent.
- **Interaction:** pointer, keyboard, transform and text-edit logic is a controller in `core/interaction` fed by `src/editor/input`; React never decides what a drag means.
- **Scene:** `buildScene` derives `RenderNode`s (world matrices, mirrors, visibility) from the document; `diffScene` produces the minimum upserts and removes.
- **Serialization:** `schemaVersion` in the JSON; validators are written by hand and drop unreadable nodes instead of failing the whole project.

## Bridge

`src/editor/bridge` is the only layer where React reads or writes the core. `useCoreSelector(topics, select)` is `useSyncExternalStore` over primitives or snapshot references, so a pointer move or pan never renders React. Sessions live in a registry (up to 5 live projects, the rest suspended as JSON), keyed by project id.

## Renderer

`src/editor/renderer` only reads the scene. `connectCore` sends scene diffs and overlay state to a client that posts them to a Worker, where `OffscreenCanvas` draws tiles within an 8 ms frame budget. Images and fonts load inside the worker; icons are rasterized on the main thread and transferred as bitmaps. If a Worker or `OffscreenCanvas` is not available, the same host runs inline on the main thread. If the worker dies, the client recreates it and gives up after 3 crashes in a minute.

- **Export:** `rasterize` waits until the images and fonts of the exported subtree are ready (30 s cap), then draws at the requested `pixelRatio`. PNG export is one file per selected shape.
- **Thumbnail:** rendered by the same renderer and uploaded by `ThumbnailSync`, apart from the autosave.
- **Hot files (`*.hot.ts`):** files that run on every frame are named `<name>.hot.ts` (today `draw/paint.hot.ts`, `draw/path.hot.ts`, `draw/frame.hot.ts`). ESLint (`pixel-kit/no-alloc-in-hot`) forbids inside their functions `new`, object and array literals, spread, closures and `map`/`filter`/`slice`/`concat`/`toSorted`, so a frame never creates garbage. Buffers and constants are preallocated at module level and reused; code that must allocate stays out of the `.hot.ts` file, or carries a `// eslint-disable-next-line pixel-kit/no-alloc-in-hot -- <reason>`. When a draw file is made allocation-free, rename it to `.hot.ts`.

## Persistence

- **Autosave:** subscribes to the `doc` topic, waits 3 s without commits and runs in `requestIdleCallback`. It sends the core's diff as `PATCH /api/projects/:id/changes { baseRev, ops[] }`, in order, with a content hash as `changeId`. A `rev` mismatch answers 409 and pauses saving.
- **MongoDB:** `projects` (with `rev`), `pages` and `nodes` collections; each op is a `bulkWrite` inside a transaction conditioned on `rev`. Legacy projects keep the whole document in `data` and are read dually until the migration script (`scripts/migrate-projects-to-nodes.ts`) moves them.
- **`PROJECT_STORAGE`:** `legacy` (default) writes `data`, `nodes` writes `pages` and `nodes`. It is switched to `nodes` only after the migration, once no writer uses `data`.
- **`STORAGE_PROVIDER`:** where new uploads (images, thumbnails, avatars) are stored. Optional, defaults to `cloudinary`, the only provider today; an unknown value fails loudly. Each asset keeps its own `provider`, so deletes and URLs go to the provider that stored it. Only `src/storage/providers/` imports a provider SDK.

## App State

Server data lives in TanStack Query (`useUser`, `useProject`, ...). The only client state outside the editor is the open tabs (`src/stores/tabs.ts`, `localStorage` + `useSyncExternalStore`). There is no Jotai and no Konva in the app.

---

## Editor Domain Design

### Pages

- Each page owns its node tree and viewport
- Switching pages does not leak state

### Selection

- Selection is ID-based
- Supports multi-select and group transforms
- No direct object mutation

---

## Backend Architecture

### API Design

- Thin controllers
- Logic delegated to services
- Explicit authorization per route

### Database Layer

- Mongoose schemas define persistence contracts
- No business logic in schemas

---

## Error Handling

- Frontend: defensive guards + user alerts
- Backend: structured error responses
- Failures are reported to the user, except the thumbnail upload, which only logs to the console and retries on the next change

---

## Scalability Considerations

- A new node kind needs a case in the scene builder (`core/scene.ts`) and a draw function in `renderer/draw`; the exhaustive switches make TypeScript flag a missing one
- Rendering cost does not depend on React: pan, zoom and drag never render components
- The document is stored per page and node, so a save writes only what changed with `PROJECT_STORAGE=nodes`; in `legacy` mode a save rewrites the whole `data` field

---

## Non-Goals

- Real-time collaboration (not implemented)
- CRDT or OT complexity
- Document state outside the core (no atoms, no React state)

---

## Summary

PixelKit is architected to handle **editor-level complexity** with:

- Functional principles
- Deterministic state transitions in a pure core
- Clear separation of concerns

This architecture is intentionally over-engineered for demonstration purposes and reflects production-grade design thinking.
