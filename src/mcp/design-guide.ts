export const SERVER_INSTRUCTIONS = [
  "pixel-kit is a design canvas. Projects belong to organizations and hold pages; each page is a tree of layers (FRAME, TEXT, IMAGE, ICON, DRAW).",
  "Read flow: list_organizations → list_projects → get_project → get_page_tree → get_nodes.",
  "Read pixelkit://docs/design-guide before designing and pixelkit://docs/node-schema for every prop, its range and its default.",
].join("\n");

export const DESIGN_GUIDE = `# Designing in pixel-kit

## Model
- A project has pages. A page has root layers; FRAME layers hold children.
- Kinds: FRAME (box, background, border, radius, shadow, auto layout), TEXT, IMAGE (an uploaded asset), ICON (from search_icons) and DRAW (freehand strokes).
- x and y are relative to the parent layer, or to the page for root layers. get_nodes also returns worldBounds in page coordinates.

## Reading
1. list_organizations, then list_projects with an organizationId.
2. get_project for the pages and the current rev.
3. get_page_tree for the layer tree. It only lists props that differ from the defaults in pixelkit://docs/node-schema. On big pages pass rootId and depth, and follow the layers that report childCount.
4. get_nodes for the full props of the layers you care about.

## Auto layout
- A FRAME with isLayout true places its children itself: flexDirection (row or column), gap, padding (or paddingTop/Right/Bottom/Left with isAllPadding true), justifyContent and alignItems. Children x and y are ignored.
- fillContainerWidth and fillContainerHeight stretch a child to its auto layout parent.
- Prefer nested auto layout frames over absolute positions: screens, cards, lists and buttons stay aligned when content changes.

## Good defaults
- Spacing on a 4 or 8 px scale; 16 to 24 px padding for cards, 24 to 48 px for sections.
- Two or three font sizes per screen, clear contrast between text and background, one accent color.
- Name layers after what they are (Header, Price, Primary button) so the user can find them.

## Limits
- get_page_tree returns at most 1500 layers per call; get_nodes at most 100 ids.
- 120 calls per minute per token. On rate_limited, wait the seconds it says.
- Errors read "<code>: <what happened>. <what to do>". Follow the second part.
`;
