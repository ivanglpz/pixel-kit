import { MAX_SCREENSHOT_PAGES } from "./call-cost";

export const REDESIGN_GUIDE_URI = "pixelkit://docs/redesign-guide";

export const REDESIGN_GUIDE_OPERATIONS = [
  "make_component",
  "add_variant",
  "insert_instance",
  "swap_instance",
  "reset_overrides",
  "update",
] as const;

const BASE_SCREENS = 3;

export const REDESIGN_GUIDE = `# Redesigning many screens in pixel-kit

A redesign stays consistent when every screen is built from the same tokens and the same components. Follow these five steps in order and don't skip ahead: a screen drawn with raw layers before its components exist will drift from the rest.

## 1. Tokens
- get_design_system returns the organization's variables and the project's components in one call. Start there.
- Missing colors, radii, spacing or text styles: add them with create_variable before drawing anything (brand/primary, surface/card, radius/md, space/4, text/body…).
- Every color, radius, gap and padding you write later binds a variable with { "var": "<name>" }. A literal hex or number on a screen is a bug in a redesign.

## 2. Components
- Build the reusable pieces on the components page: header, sidebar, buttons, inputs, cards, table rows, empty states. Create it with create_page role "components" or let the first make_component create it.
- Draw each piece once as a FRAME with auto layout and bound variables, then apply_operations with make_component.
- States and sizes are variants: add_variant (Primary/Secondary, Small/Large, Hover…). Prefer one component set with variants over near-duplicate components.
- Check the components page with screenshot before moving on.

## 3. ${BASE_SCREENS} base screens
- Pick the ${BASE_SCREENS} most different screens (for example a list, a detail and a form) and build only those.
- Place every piece with insert_instance and change only what differs per screen with update on "<instanceId>><path>" (text, image, colors, visibility). get_page_tree with expandInstances true shows the paths.
- When a base screen needs something new, add it to a component or a new variant, never as loose layers on the screen.
- Review the ${BASE_SCREENS} with screenshot_pages and get them approved before continuing: they fix the layout grid, spacing and hierarchy for the rest.

## 4. The rest in batches
- Build the remaining screens in batches of up to ${MAX_SCREENSHOT_PAGES}, copying the structure of the closest base screen.
- Use only instances plus overrides. If a screen seems to need a raw layer, stop and add a component or variant first.
- Fixing something shared (a header, a button) means editing the component on the components page: every instance on every screen follows. Use swap_instance to change which component or variant an instance uses, and reset_overrides to drop overrides that no longer apply.

## 5. Review
- After each batch, screenshot_pages with the batch (up to ${MAX_SCREENSHOT_PAGES} pages per call) and compare the screens side by side: same header, same spacing, same type scale, same colors.
- list_components shows how many instances each component has; a component with zero instances or a screen with many raw layers points to drift.
- Fix drift at the source (variable, component or variant), then review the batch again.
`;
