---
name: react-best-practices
description: Performance checklist for React and Next.js apps (heavy libraries and lazy loading, narrow entry points instead of barrels on hot routes, parallel requests, re-renders on high-frequency events, long lists, canvas rendering, hydration with persisted state). Use when auditing or fixing slow routes, bundle size, slow dev compiles, janky interactions, slow lists or request waterfalls. Not for how to write or structure a component.
---

# Performance

Memoization, immutability and file structure live in `react-hooks`, `functional-react` and `component-structure`. Apply only what the profile shows is relevant; every finding names its cost.

- **Heavy libraries** (charts, canvas engines, PDF, editors, AI SDKs on the client) load once, through one wrapper, with `next/dynamic` (`ssr: false` when they touch `window`) or `await import(...)` at the moment of use, in parallel with `Promise.all`. Never import them from a shared module that every route loads.
- **Barrels on hot routes.** A fat barrel can pull a whole feature into a route (dev bundlers don't always prune re-exports). On hot cross-feature paths use a narrow entry point, never a deep import.
- **Parallel requests.** Independent calls in a service, a `mutationFn` or an API handler go through `Promise.all` (or `Promise.allSettled` for bulk outcomes), never awaited one after another. Dependent queries chain through `skipToken` or `enabled`.
- **Server work.** API handlers and server code select only the fields they need, use indexes for their filters, paginate lists and never run a query per item in a loop.
- **Memoization.** With the Compiler on, none by default. With it off, memoize the values that feed memoized children, context or effects, and expensive derivations; measure before memoizing anything else.
- **High-frequency interaction** (drag, resize, pointer move, zoom, scroll). Keep the hot path out of React state when only the canvas or the DOM needs it, commit on end; throttle to animation frames; subscribe components to the narrowest atom or selector so one change doesn't re-render the whole tree.
- **Canvas.** Split static and interactive content into separate layers; cache complex static nodes; disable listening on nodes that never take events; avoid re-creating node objects every render; batch draws instead of redrawing per change.
- **Typing in a filter or search box.** Debounce the server query; for heavy client-side filtering of a big list, `useDeferredValue` keeps the input responsive.
- **Long lists.** Server pagination first. For long client-rendered lists, virtualization or `content-visibility: auto` with `contain-intrinsic-size`.
- **Images.** Correctly sized, lazy where off-screen, through the framework's image component or a CDN transform; never full-size originals as thumbnails.
- **Hydration.** State restored from `localStorage` or a persisted cache can make the client's first render differ from the server's. Don't branch on `window` or stored values during render; wait for the query or session state, or use `useSyncExternalStore` with a server snapshot. Bump the persisted cache buster when a persisted shape changes.
