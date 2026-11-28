---
name: ui-ux
description: Visual and interaction standards - hierarchy, layout and spacing, component reuse, buttons, menus, dialogs, panels and toolbars, data display, loading/empty/error states, accessibility and copy - plus how to read the project's tokens and settled patterns, a review checklist and how to pull references from Mobbin. Use when building or changing any screen, panel, card, chart, menu, dialog, toolbar, tab or form, when reviewing UI, and when the user says "mejora la ui", "mejora la ux", "se ve feo", "no se ve bien", "hazlo más bonito", "pulir", "diseño", "mucho scroll", "separa en tabs", "revisa la ui", "dale más diseño", "que sea fácil de usar", "usa mobbin" or "busca referencias".
---

# UI and UX

Every screen should look like it was built by one person. Reuse what exists before styling anything by hand, and don't introduce a new color, size, radius or pattern when the project already has one.

## 1. Read the project first

- Tokens: the styling system in `{styles_dir}` (theme config, CSS variables, the primitives' variants). Colors, type scale, spacing, radii and shadows come from there.
- Primitives and shared components in `{shared_dir}`: buttons, dialogs, menus, popovers, tooltips, inputs, context menus.
- Theme support: `{theme}`.
- Settled patterns: `Settled decisions` in `.claude/project.md`. Follow them; change one only when the user asks. When a new pattern gets settled with the user, add one line there.
- An existing screen that solves something similar is the reference.

## 2. Color

- Only the project's tokens; no new hex values in new code. Semantic roles (text primary, secondary, muted; border; surface; selected; brand; destructive; success) map to tokens, not to raw palette steps.
- Faint text is only for meta (timestamps, hints), never for content the user has to read. Body text meets 4.5:1 contrast; large text and UI boundaries 3:1.
- Destructive color only for irreversible actions and errors.
- Never use color alone to carry meaning: pair it with a label, icon or value.
- With dark mode, every new color has its dark counterpart through the tokens; check both.

## 3. Typography

- A short scale from the tokens: meta, body, section title, page title, display value. No arbitrary sizes.
- One `h1` per screen; truncate it when it holds a user-provided name.
- Weights: semibold for titles and key values, medium for labels and controls, normal for body.
- Numbers: tabular figures in values that change or align in columns, locale formatting; dates through one formatter, never `toString()`.

## 4. Layout and spacing

- One spacing scale (4px steps); the same gaps between sections and between cards on every screen of a flow.
- Containers: one radius for cards, a smaller one for nested containers and controls, full for avatars and pills. Never a bordered card inside a bordered card; group inside with a divider or a subtle surface.
- Screens with more than about one viewport of content split into tabs or sections by category, with the header fixed and only the content scrolling.
- Tools and editors: the work surface gets the space; panels are fixed width, collapsible, and scroll on their own; toolbars group related actions with separators; the selected tool and object are always visible.
- Screens meant for small viewports work from about 400px wide: grids start at one column, rows wrap, no fixed widths wider than the screen. Long text (names, emails) truncates with a `title` holding the full value.

## 5. Components

- Use the primitives; don't hand-style a `<button>` when the button component fits, and never rebuild a dropdown, dialog, tooltip or context menu.
- Buttons through their variants, never colored by hand: one primary per region, a secondary for the next positive action, outline or ghost for neutral and tertiary actions, destructive only for irreversible ones and always last. Labels are a short verb plus object in sentence case ("Export image", "Delete page").
- Icon-only buttons have an `aria-label` and a tooltip with the same text (and its shortcut when there is one), with a hit area of at least 32px.
- Menus: a non-interactive header first when it adds context, groups split with separators, submenu triggers show their current value, the destructive item last after a separator, shortcuts right-aligned.
- Dialogs: title, one description paragraph that says what happens and what is lost, footer with Cancel before the confirm button. Close on success; on error stay open and show the error.
- Inputs: visible label (or `aria-label` in dense panels), units next to numeric inputs, validation on blur or submit with the message under the field; numeric inputs accept keyboard stepping.

## 6. Data display

- Charts and tables sit in a container with a title and, when the metric isn't obvious, a short explanation. Legends are static and outside the plot.
- Give chart libraries a numeric height, not `"100%"`, unless they observe their container.
- Tables: a toolbar with search on the left and the primary action on the right; a selection bar with bulk actions only while something is selected; row actions in one labeled menu in the last column; pagination when the list is longer than a page.

## 7. States

- Every async surface renders four states: loading, error with retry, empty with its reason, and data.
- Loading keeps the final size of the content (skeleton or placeholder) so nothing jumps when data arrives.
- Empty states say why there is nothing and, when the user can fix it, carry the action. Error states say what failed and offer retry; never show a raw backend message.
- While a mutation is pending its button is disabled and says so; feedback goes through toasts (`.claude/rules/errors.md`).
- Editors show save status (saving, saved, failed with retry) and never lose unsaved work silently.

## 8. Interaction and accessibility

- Navigation is a link (so it can open in a new tab) and an action is a button. No `onClick` on a `div` or `span`.
- Everything interactive is reachable with the keyboard and shows focus. Keep a visible focus ring whenever you remove the outline.
- Keyboard shortcuts are discoverable (tooltips, menus), don't fire while typing in inputs, and follow platform conventions (Cmd on macOS, Ctrl elsewhere).
- Decorative icons get `aria-hidden`; the active tab gets `aria-current`; loading and empty regions use `role="status"`.
- Tooltips add detail but never hold the only copy of something the user needs to act.
- Motion: color and opacity transitions for hover and active states and the primitives' own animations; nothing that moves the layout; respect `prefers-reduced-motion`.

## 9. Copy

- With i18n, all text through it in every locale; translations run longer than English, so leave room and let rows wrap.
- Buttons, menu items and tabs in sentence case. Titles follow the casing the rest of the screen uses.
- Name things the way the user sees them in the product, never by table or API names.
- Errors say what happened and what to do next, without blame or jargon.

## 10. References in Mobbin

When asked to "give it more design", "make it easier to use" or to look at Mobbin, search before drawing anything, following the skill `mobbin`: the right tool and parameters, queries in English naming the component and the kind of product, the pattern that repeats across most screens, translated to the project's tokens and primitives, and two to four screens cited by their `mobbin_url`.

## Reviewing UI

When asked to improve or review a screen, go through it in this order and fix what you find before proposing anything new:

1. Does it reuse the primitives and shared components, or is something hand-built?
2. Colors, sizes and radii from the tokens only, in every supported theme?
3. All four states, with no layout jump between loading and data?
4. Hierarchy: one clear title, one primary action per region, secondary information visually quieter?
5. Too much scroll or too many controls at once? Split by category, collapse, or progressive disclosure.
6. Narrow width, collapsed panels, long text, translations, keyboard alone.

Report what changed as user-visible outcomes, not as a list of classes.

## Before finishing UI work

Check the change, by reading the code, against: the narrowest width the screen supports, collapsed panels, a long name, zero and empty data, every supported theme and locale, and keyboard alone. If any of those breaks, fix it before reporting the task as done.
