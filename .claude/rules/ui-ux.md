---
paths:
  - "**/*.tsx"
---

# UI and UX

Before building or changing a screen, panel, card, menu, dialog, toolbar or tab, load the skill `ui-ux`: hierarchy, layout, component use, states, accessibility, copy and the review checklist. The project's own tokens and settled patterns are in `.claude/project.md` (`{styles_dir}`, `{theme}`, `Settled decisions`).

## Always

- Reuse before styling: the project's primitives, its shared components, and an existing screen as the reference. Never hand-build a dropdown, dialog, tooltip, context menu or styled `<button>` that a primitive covers.
- Buttons use the button component's variants; never color a button by hand. One primary action per region; destructive actions only for irreversible operations and always last.
- Colors, type sizes, spacing and radii come from the project's tokens; no new hex values or arbitrary sizes in new code. Follow `{theme}`: if the app supports dark mode, every new color works in both themes; if it is light-only, don't add dark overrides.
- One `h1` per screen. Never a bordered card inside a bordered card.
- Every async surface has loading (same size as the content), error with retry, empty with its reason, and data.
- Links navigate, buttons act; icon-only buttons have an `aria-label` and a tooltip; nothing interactive is a `div`; focus stays visible; keyboard shortcuts never steal focus from text inputs.
- Works at about 400px wide when the screen is meant for small viewports; long names truncate with a `title`.
