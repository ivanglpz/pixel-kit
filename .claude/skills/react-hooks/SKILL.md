---
name: react-hooks
description: React hooks as they work in this repo's React version, with or without the React Compiler (per .claude/project.md), plus the framework's routing hooks and Server/Client boundary. Use when writing or reviewing effects, refs, useEffectEvent, useSyncExternalStore, router hooks, the "use client" boundary, or when fixing a react-hooks or React Compiler lint error. Also when the user says "qué hook uso", "el compiler se salta este componente", "se renderiza de más", "loop infinito" or "error de hidratación".
---

# React hooks

## 1. Check what the app has

Before deciding, read `package.json` and `.claude/project.md`:

| Fact | Where | Consequence |
|---|---|---|
| React version | `react` in `package.json` | `useEffectEvent` exists from 19.2; `use`, Actions and `useOptimistic` from 19; with 18, read the latest values in effects through a ref updated in an effect |
| React Compiler | `{react_compiler}`, framework config | On: no new manual memoization. Off: memoize where identity or a measured cost needs it |
| Router | `{routes_dir}` | App Router: `next/navigation` hooks and Server Components. Pages Router: `next/router` and everything is a client component |
| Lint | `eslint-plugin-react-hooks` version | v5+ has the Compiler rules (`purity`, `refs`, `immutability`, `set-state-in-effect`…); older versions only `rules-of-hooks` and `exhaustive-deps` |

Keep existing `useMemo`, `useCallback` and `memo` wrappers; don't strip them as a drive-by change.

## 2. Pick the tool

| You need | Use | Not |
|---|---|---|
| Server data | A TanStack Query hook (skill `tanstack-query`) | `useEffect` + `useState` |
| Reset state when an id changes | `key={projectId}` on the component | An effect that resets |
| Sync with something outside React (listener, timer, `ResizeObserver`, `matchMedia`, canvas library, keyboard shortcuts) | `useEffect` with cleanup | |
| Read the latest props or state inside that effect without re-running it | `useEffectEvent` (React 19.2+), else a ref written in an effect | `ref.current = value` during render, dropping deps |
| A value that differs between server and client render | `useSyncExternalStore` with a server snapshot | Reading `window` in render |
| Client state shared across the tree | An atom or the project's store | Copying server data into it; context for fast-changing values |
| Form state and validation | The form library the surrounding code uses | Controlled `useState` per field in big forms |
| Read or change the URL | The router's own hooks | `window.location` |
| A DOM or canvas node | `useRef<HTMLDivElement>(null)` / the library's ref type | `document.querySelector` |

## 3. Traps

**useEffect.** Only for external systems. Return a cleanup for every listener, timer, observer or subscription. StrictMode in dev runs setup, cleanup, setup on mount; if that breaks something, the cleanup is wrong. The result of `useQuery` or `useMutation` is a new object every render, so depend on `query.data` or the exact field, never the whole result.

**useRef.** Pass the initial value: `useRef<HTMLDivElement>(null)`. Never read or write `.current` during render. Names ending in `Ref` are treated as refs by the lint, so don't use that suffix for plain objects.

**useEffectEvent.** Wraps the non-reactive part of an effect so it always sees the latest committed props and state. Call it only from effects in the same component, never during render, never pass it to children or other hooks, never list it in deps, and don't use it to dodge a real dependency.

**useMemo / useCallback.** With the Compiler on, a new one needs a reason (an effect that needs a stable identity, truly expensive work) and deps exactly as the Compiler infers them; narrower deps make it skip the component. With the Compiler off, use them for values passed to memoized children, context values, effect deps and expensive derivations, with complete deps.

**useContext.** Every consumer re-renders when `value` changes identity, and `memo` doesn't stop it. Fast-changing values (pointer position, drag state) don't go in context.

**High-frequency events** (pointer move, drag, wheel, resize). Don't `setState` on every event for values only the canvas or the DOM needs; update the external node in the handler and commit to state on end, or throttle to animation frames.

## 4. React Compiler and its lint (when on)

The Compiler memoizes components and hooks that follow the rules. If a function breaks one, it is skipped silently; the lint is the signal. It only compiles PascalCase functions that return JSX or call hooks, and `use*` functions that call hooks.

| Lint rule | What breaks it | Fix |
|---|---|---|
| `purity` | `Date.now()`, `new Date()`, `Math.random()`, `crypto.randomUUID()` in render | Lazy `useState` initializer, or a handler or effect |
| `refs` | Reading or writing `ref.current` during render | Effects or handlers; `useEffectEvent` for latest values |
| `immutability` | Mutating props, state, hook results or the query cache | Skill `functional-react` |
| `globals` | Assigning module variables during render | State, a ref or an atom |
| `set-state-in-render` | Unconditional `setState` in render | Derive the value; a guarded `if (previousId !== id)` set is allowed |
| `static-components` | Components declared inside components | Module-level component |
| `error-boundaries` | `try/catch` around child rendering | An error boundary |
| `incompatible-library` (warn) | APIs the Compiler can't track (React Hook Form `watch()`) | The library's subscription hook (`useWatch`) |

`"use no memo"` as the first statement opts a function out. It is a temporary debugging tool; don't commit it.

## 5. Next.js

- **App Router**: files in `app/` are Server Components unless marked. Hooks only run in Client Components (`"use client"` or imported from one). Props that cross into a Client Component must be serializable. `useSearchParams` needs a `<Suspense>` above it so the rest of the route still prerenders.
- **Pages Router**: every page is a client component rendered on the server first. Data for the first render comes from the query hooks or from `getServerSideProps`/`getStaticProps`; `router.query` is empty on the first render of a statically optimized page until `router.isReady`.
- Either way, browser-only values (`window`, `localStorage`, `matchMedia`, canvas sizes) read during render cause hydration mismatches. Use `useSyncExternalStore`, an effect, or a client-only dynamic import (`next/dynamic` with `ssr: false`) for canvas libraries.

## Checklist

1. Is this server data? Use React Query, not an effect.
2. Does every effect talk to an external system and clean up after itself?
3. Are there `ref.current` reads, impure calls or mutations in render?
4. Is new manual memoization justified for this repo's Compiler setting, with complete deps?
5. Does the code read `window` during render, or use hooks outside a client component?
