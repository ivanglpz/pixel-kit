import {
  createSteps,
  DRAG_TICKS,
  keep,
  lerp,
  type ClipScript,
  type ClipStep,
  type ScenePoint,
} from "./clip-scene";
import {
  addLayer,
  CANVAS_CENTER,
  DEFAULT_CAMERA,
  EMPTY_WORLD,
  findLayer,
  iconCellPoint,
  INK_FILL,
  layerCenter,
  lerpRect,
  makeLayer,
  NEUTRAL_FILL,
  rectBetween,
  removeLayer,
  rotationHandlePoint,
  swatchPoint,
  SWATCHES,
  toolPoint,
  UI,
  updateLayer,
  variableOptionPoint,
  withWorld,
  type ClipLayer,
  type ClipVariable,
  type EditorWorld,
  type SceneRect,
} from "./clip-world";
import type { ClipId } from "./docs-clips";
import { SCENE_EXAMPLE_TOKEN } from "./mcp-scene";

export interface ClipCopy {
  readonly text: string;
}

type Script = ClipScript<EditorWorld>;
type Step = ClipStep<EditorWorld>;

const { pause, move, click, drag, press, type, animate, set } =
  createSteps<EditorWorld>();

const REST: ScenePoint = { x: 70, y: 88 };
const HOLD_END = 70;

const ICON_QUERY = "heart";
export const VARIABLE_NAME = "brand";
export const TOKEN_NAME = "Claude Code";
export const EXPORT_FILE = "shape-1.png";

const VARIABLES: readonly ClipVariable[] = [
  {
    id: "brand",
    name: "brand",
    kind: "color",
    values: { light: SWATCHES[0], dark: "#a78bfa" },
  },
  {
    id: "accent",
    name: "accent",
    kind: "color",
    values: { light: SWATCHES[1], dark: "#38bdf8" },
  },
  {
    id: "surface",
    name: "surface",
    kind: "color",
    values: { light: "#ffffff", dark: "#27272a" },
  },
  {
    id: "ink",
    name: "ink",
    kind: "color",
    values: { light: INK_FILL, dark: "#fafafa" },
  },
  {
    id: "radius-lg",
    name: "radius-lg",
    kind: "number",
    values: { light: "2", dark: "2" },
  },
];

function variablesById(ids: readonly string[]): readonly ClipVariable[] {
  return VARIABLES.filter((variable) => ids.includes(variable.id));
}

const CARD_LAYERS: readonly ClipLayer[] = [
  makeLayer(
    "card",
    "frame",
    { x: 34, y: 28, w: 32, h: 52 },
    { fillVar: "surface", radiusVar: "radius-lg", fill: "#ffffff" },
  ),
  makeLayer(
    "card-title",
    "text",
    { x: 38, y: 34, w: 24, h: 8 },
    { fillVar: "ink", text: "Pixel Kit" },
  ),
  makeLayer(
    "card-button",
    "frame",
    { x: 38, y: 66, w: 24, h: 9 },
    { fillVar: "brand", radiusVar: "radius-lg" },
  ),
];

const TRIO_A = makeLayer("a", "frame", { x: 28, y: 34, w: 12, h: 22 });
const TRIO_B = makeLayer(
  "b",
  "frame",
  { x: 44, y: 40, w: 12, h: 22 },
  { fill: SWATCHES[1] },
);
const TRIO_C = makeLayer(
  "c",
  "frame",
  { x: 60, y: 32, w: 12, h: 22 },
  { fill: SWATCHES[2] },
);
const TRIO: readonly ClipLayer[] = [TRIO_A, TRIO_B, TRIO_C];

function offset(rect: SceneRect, dx: number, dy: number): SceneRect {
  return { x: rect.x + dx, y: rect.y + dy, w: rect.w, h: rect.h };
}

function rectOf(layer: ClipLayer): SceneRect {
  return { x: layer.x, y: layer.y, w: layer.w, h: layer.h };
}

function intersects(a: SceneRect, b: SceneRect): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  );
}

function marqueeDrag(from: ScenePoint, to: ScenePoint): Step {
  return drag(to, (world, progress, cursor) => {
    const marquee = rectBetween(from, cursor);
    return {
      ...world,
      marquee: progress === 1 ? null : marquee,
      selection: world.layers
        .filter((layer) => intersects(marquee, layer))
        .map((layer) => layer.id),
    };
  });
}

function dragLayer(
  id: string,
  layer: SceneRect,
  dx: number,
  dy: number,
): readonly Step[] {
  const center = layerCenter(layer);
  return [
    move(center),
    drag({ x: center.x + dx, y: center.y + dy }, (world, progress) =>
      updateLayer(world, id, offset(layer, dx * progress, dy * progress)),
    ),
  ];
}

function frameClip(): Script {
  const from = { x: 36, y: 30 };
  return {
    start: REST,
    world: EMPTY_WORLD,
    steps: [
      pause(10),
      press(["W"], (world) => ({ ...world, tool: "FRAME" })),
      move(from),
      drag({ x: 64, y: 74 }, (world, _progress, cursor) =>
        addLayer(world, makeLayer("frame", "frame", rectBetween(from, cursor))),
      ),
      set((world) => ({ ...world, tool: "MOVE" })),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function textClip(copy: ClipCopy): Script {
  return {
    start: REST,
    world: EMPTY_WORLD,
    steps: [
      pause(10),
      press(["R"], (world) => ({ ...world, tool: "TEXT" })),
      move({ x: 38, y: 50 }),
      click((world) => ({
        ...addLayer(
          world,
          makeLayer("text", "text", { x: 38, y: 46, w: 26, h: 9 }),
        ),
        tool: "MOVE",
        focus: "text",
      })),
      type(copy.text, (world, typed) =>
        updateLayer(world, "text", { text: typed }),
      ),
      pause(16),
      set((world) => ({ ...world, focus: "none" })),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function imageClip(): Script {
  const fileStart = { x: 92, y: 74 };
  return {
    start: fileStart,
    world: EMPTY_WORLD,
    steps: [
      pause(10),
      press(["E"], (world) => ({ ...world, tool: "IMAGE", file: fileStart })),
      drag(
        { x: 44, y: 48 },
        (world, _progress, cursor) => ({ ...world, file: cursor }),
        40,
        false,
      ),
      set((world) =>
        addLayer(
          { ...world, file: null, tool: "MOVE" },
          makeLayer("photo", "image", { x: 32, y: 30, w: 24, h: 38 }),
        ),
      ),
      pause(20),
      move({ x: 62, y: 70 }),
      press(["Mod", "V"], (world) =>
        addLayer(
          world,
          makeLayer(
            "pasted",
            "image",
            { x: 54, y: 52, w: 16, h: 26 },
            { fill: SWATCHES[1] },
          ),
        ),
      ),
      pause(HOLD_END),
    ],
  };
}

function iconClip(): Script {
  return {
    start: REST,
    world: EMPTY_WORLD,
    steps: [
      pause(10),
      press(["A"], (world) => ({ ...world, tool: "ICON", popover: "icons" })),
      move(UI.iconSearch),
      click((world) => ({ ...world, focus: "search" })),
      type(ICON_QUERY, (world, typed) => ({ ...world, iconQuery: typed })),
      move(iconCellPoint(0)),
      click((world) => ({
        ...addLayer(
          world,
          makeLayer(
            "icon",
            "icon",
            { x: 52, y: 44, w: 12, h: 19 },
            { icon: "heart", fill: SWATCHES[3] },
          ),
        ),
        popover: "none",
        focus: "none",
        tool: "MOVE",
        iconQuery: "",
      })),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function wavePoint(index: number): ScenePoint {
  const progress = index / 8;
  return {
    x: lerp(30, 70, progress),
    y: 56 - 16 * Math.sin(progress * Math.PI * 2),
  };
}

const WAVE_START = wavePoint(0);
const WAVE_REST: readonly ScenePoint[] = Array.from({ length: 8 }, (_, index) =>
  wavePoint(index + 1),
);

function drawClip(): Script {
  return {
    start: REST,
    world: EMPTY_WORLD,
    steps: [
      pause(10),
      press(["S"], (world) => ({ ...world, tool: "DRAW" })),
      move(WAVE_START),
      set((world) =>
        addLayer(
          world,
          makeLayer(
            "path",
            "path",
            { x: 30, y: 40, w: 40, h: 32 },
            { points: [WAVE_START], fill: SWATCHES[0] },
          ),
        ),
      ),
      ...WAVE_REST.map((point) =>
        drag(
          point,
          (world, _progress, cursor) => {
            const layer = findLayer(world, "path");
            if (layer === null) return world;
            return updateLayer(world, "path", {
              points: [...layer.points, cursor],
            });
          },
          7,
          false,
        ),
      ),
      set((world) => ({ ...world, tool: "MOVE" })),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function selectClip(): Script {
  return {
    start: REST,
    world: withWorld({ layers: TRIO }),
    steps: [
      pause(10),
      move(layerCenter(TRIO_A)),
      click((world) => ({ ...world, selection: ["a"] })),
      move(layerCenter(TRIO_B)),
      press(["Shift", "click"]),
      click((world) => ({ ...world, selection: ["a", "b"] })),
      pause(14),
      move({ x: 25, y: 76 }),
      click((world) => ({ ...world, selection: [] }), false),
      marqueeDrag({ x: 25, y: 76 }, { x: 75, y: 28 }),
      pause(24),
      press(["Escape"], (world) => ({ ...world, selection: [] })),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function transformClip(): Script {
  const start = { x: 36, y: 34, w: 14, h: 24 };
  const moved = offset(start, 6, 4);
  const corner = { x: moved.x + moved.w, y: moved.y + moved.h };
  const scaled = { ...moved, w: moved.w * 1.4, h: moved.h * 1.4 };
  const grown = {
    x: scaled.x - 3,
    y: scaled.y - 4.8,
    w: scaled.w + 6,
    h: scaled.h + 9.6,
  };
  const top = rotationHandlePoint(grown);
  return {
    start: REST,
    world: withWorld({
      layers: [makeLayer("box", "frame", start)],
      selection: ["box"],
    }),
    steps: [
      pause(10),
      ...dragLayer("box", start, 6, 4),
      move(corner),
      press(["Shift"], keep, 50),
      drag({ x: scaled.x + scaled.w, y: scaled.y + scaled.h }, (world, p) =>
        updateLayer(world, "box", lerpRect(moved, scaled, p)),
      ),
      press(["Alt"], keep, 50),
      drag({ x: grown.x + grown.w, y: grown.y + grown.h }, (world, p) =>
        updateLayer(world, "box", lerpRect(scaled, grown, p)),
      ),
      move(top),
      press(["Shift"], keep, 50),
      drag({ x: top.x + 10, y: top.y + 3 }, (world, p) =>
        updateLayer(world, "box", { rotation: Math.round((p * 45) / 15) * 15 }),
      ),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function groupClip(): Script {
  const rowRect = (index: number): SceneRect => ({
    x: 32 + index * 13,
    y: 40,
    w: 11,
    h: 20,
  });
  return {
    start: REST,
    world: withWorld({ layers: TRIO }),
    steps: [
      pause(10),
      move({ x: 25, y: 76 }),
      marqueeDrag({ x: 25, y: 76 }, { x: 75, y: 28 }),
      pause(10),
      press(["Shift", "A"], (world) => ({
        ...world,
        layers: [
          makeLayer(
            "group",
            "frame",
            { x: 30, y: 36.8, w: 41, h: 26.4 },
            { fill: NEUTRAL_FILL, isAutoLayout: true },
          ),
          ...world.layers,
        ],
        selection: ["group"],
      })),
      animate(20, (world, progress) =>
        TRIO.reduce(
          (next, layer, index) =>
            updateLayer(
              next,
              layer.id,
              lerpRect(rectOf(layer), rowRect(index), progress),
            ),
          world,
        ),
      ),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function duplicateClip(): Script {
  const original = { x: 32, y: 36, w: 14, h: 24 };
  const center = layerCenter(original);
  return {
    start: REST,
    world: withWorld({
      layers: [makeLayer("shape", "frame", original)],
      selection: ["shape"],
    }),
    steps: [
      pause(10),
      move(center),
      press(["Alt", "drag"], keep, 50),
      drag({ x: center.x + 20, y: center.y }, (world, progress) => {
        const copy = makeLayer(
          "copy",
          "frame",
          offset(original, 20 * progress, 0),
        );
        return addLayer(removeLayer(world, "copy"), copy);
      }),
      pause(14),
      press(["Mod", "C"]),
      press(["Mod", "V"], (world) =>
        addLayer(
          world,
          makeLayer("pasted", "frame", offset(original, 24, 6), {
            fill: SWATCHES[1],
          }),
        ),
      ),
      pause(20),
      press(["Backspace"], (world) => removeLayer(world, "pasted")),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function undoClip(): Script {
  const original = { x: 30, y: 36, w: 14, h: 24 };
  const moved = offset(original, 22, 4);
  return {
    start: REST,
    world: withWorld({
      layers: [makeLayer("shape", "frame", original)],
      selection: ["shape"],
    }),
    steps: [
      pause(10),
      ...dragLayer("shape", original, 22, 4),
      move(REST),
      press(["Mod", "Z"], (world) => ({
        ...updateLayer(world, "shape", original),
        isSettling: true,
      })),
      pause(24),
      press(["Mod", "Shift", "Z"], (world) =>
        updateLayer(world, "shape", moved),
      ),
      pause(HOLD_END),
    ],
  };
}

function toolsClip(): Script {
  const keys = [
    ["W", "FRAME"],
    ["E", "IMAGE"],
    ["R", "TEXT"],
    ["A", "ICON"],
    ["S", "DRAW"],
    ["Q", "MOVE"],
  ] as const;
  return {
    start: { x: 14, y: 60 },
    world: EMPTY_WORLD,
    steps: [
      pause(10),
      move({ x: 9, y: 40 }),
      ...keys.flatMap(([key, tool]): readonly Step[] => [
        press([key], (world) => ({ ...world, tool }), 24),
        pause(14),
      ]),
      move(toolPoint(0)),
      pause(HOLD_END),
    ],
  };
}

function zoomTo(focus: ScenePoint, zoom: number) {
  return {
    zoom,
    x: (1 - zoom) * (focus.x - CANVAS_CENTER.x),
    y: (1 - zoom) * (focus.y - CANVAS_CENTER.y),
  };
}

function zoomPanClip(): Script {
  const focus = { x: 50, y: 64 };
  const zoomed = zoomTo(focus, 1.8);
  return {
    start: REST,
    world: withWorld({ layers: CARD_LAYERS, variables: VARIABLES }),
    steps: [
      pause(10),
      move(focus),
      press(["Mod", "scroll"], keep, 56),
      animate(40, (world, progress) => ({
        ...world,
        camera: zoomTo(focus, lerp(1, 1.8, progress)),
      })),
      pause(10),
      press(["scroll"], keep, 46),
      animate(30, (world, progress) => ({
        ...world,
        camera: { ...zoomed, y: zoomed.y + 14 * progress },
      })),
      press(["middleDrag"], keep, 50),
      drag(
        { x: focus.x - 10, y: focus.y - 6 },
        (world, progress) => ({
          ...world,
          camera: {
            ...zoomed,
            x: zoomed.x - 10 * progress,
            y: zoomed.y + 14 - 6 * progress,
          },
        }),
        DRAG_TICKS,
        false,
      ),
      pause(10),
      press(["Shift", "1"], (world) => ({
        ...world,
        camera: DEFAULT_CAMERA,
        isSettling: true,
      })),
      pause(HOLD_END),
    ],
  };
}

function variablesCreateClip(): Script {
  const existing = variablesById(["ink"]);
  const row = existing.length;
  return {
    start: REST,
    world: withWorld({ layers: CARD_LAYERS.slice(0, 1), variables: existing }),
    steps: [
      pause(10),
      move(UI.sidebarVariables),
      click((world) => ({ ...world, sidebar: "variables" })),
      move(UI.newVariable),
      click((world) => ({ ...world, draftVariable: "", focus: "variable" })),
      type(VARIABLE_NAME, (world, typed) => ({
        ...world,
        draftVariable: typed,
      })),
      move(swatchPoint(0, row + 1)),
      click((world) => ({
        ...world,
        draftVariable: null,
        focus: "none",
        variables: [...world.variables, ...variablesById(["brand"])],
      })),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function variablesUseClip(): Script {
  return {
    start: REST,
    world: withWorld({
      layers: [
        makeLayer(
          "card",
          "frame",
          { x: 34, y: 30, w: 32, h: 48 },
          { fill: NEUTRAL_FILL, radius: 0 },
        ),
      ],
      selection: ["card"],
      variables: variablesById(["brand", "accent", "radius-lg"]),
    }),
    steps: [
      pause(10),
      move(UI.fillVariable),
      click((world) => ({ ...world, popover: "fillVariables" })),
      move(variableOptionPoint(0)),
      click((world) => ({
        ...updateLayer(world, "card", { fillVar: "brand" }),
        popover: "none",
      })),
      move(UI.radiusVariable),
      click((world) => ({ ...world, popover: "radiusVariables" })),
      move(variableOptionPoint(0)),
      click((world) => ({
        ...updateLayer(world, "card", { radiusVar: "radius-lg" }),
        popover: "none",
      })),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function variablesCombineClip(): Script {
  return {
    start: REST,
    world: withWorld({
      layers: CARD_LAYERS,
      variables: variablesById(["brand", "surface", "ink", "radius-lg"]),
      sidebar: "variables",
      isSettling: true,
    }),
    steps: [
      pause(16),
      move(UI.modeDark),
      click((world) => ({ ...world, mode: "dark" })),
      pause(46),
      move(UI.modeLight),
      click((world) => ({ ...world, mode: "light" })),
      pause(30),
      move(UI.modeDark),
      click((world) => ({ ...world, mode: "dark" })),
      pause(HOLD_END),
    ],
  };
}

function exportClip(): Script {
  return {
    start: REST,
    world: withWorld({
      layers: CARD_LAYERS,
      variables: VARIABLES,
      selection: ["card"],
    }),
    steps: [
      pause(10),
      move(UI.exportScale),
      click((world) => ({ ...world, popover: "scale" })),
      move(UI.exportScaleOption),
      click((world) => ({ ...world, popover: "none", exportScale: "2x" })),
      move(UI.exportButton),
      click((world) => ({ ...world, toast: "exported" })),
      pause(HOLD_END),
    ],
  };
}

function shareClip(): Script {
  return {
    start: REST,
    world: withWorld({ layers: CARD_LAYERS, variables: VARIABLES }),
    steps: [
      pause(10),
      move(UI.share),
      click((world) => ({ ...world, isShareOpen: true })),
      move(UI.publicSwitch),
      click((world) => ({ ...world, isPublic: true })),
      move(UI.copyLink),
      click((world) => ({ ...world, copied: "link" })),
      pause(HOLD_END),
    ],
  };
}

function remixClip(): Script {
  return {
    start: REST,
    world: withWorld({
      screen: "public",
      layers: CARD_LAYERS,
      variables: VARIABLES,
    }),
    steps: [
      pause(20),
      move(UI.remix),
      click((world) => ({ ...world, screen: "editor", toast: "remixed" })),
      move(REST),
      pause(HOLD_END),
    ],
  };
}

function mcpTokenClip(): Script {
  return {
    start: REST,
    world: withWorld({ layers: CARD_LAYERS, variables: VARIABLES }),
    steps: [
      pause(10),
      move(UI.avatar),
      click((world) => ({ ...world, popover: "profile" })),
      move(UI.profileSettings),
      click((world) => ({ ...world, popover: "none", screen: "settings" })),
      move(UI.settingsTokens),
      click((world) => ({ ...world, settingsSection: "tokens" })),
      move(UI.tokenName),
      click((world) => ({ ...world, focus: "token" })),
      type(TOKEN_NAME, (world, typed) => ({ ...world, tokenName: typed })),
      move(UI.createToken),
      click((world) => ({
        ...world,
        focus: "none",
        token: SCENE_EXAMPLE_TOKEN,
      })),
      move(UI.copyToken),
      click((world) => ({ ...world, copied: "token" })),
      pause(HOLD_END),
    ],
  };
}

export function clipScript(id: ClipId, copy: ClipCopy): Script {
  switch (id) {
    case "frame":
      return frameClip();
    case "text":
      return textClip(copy);
    case "image":
      return imageClip();
    case "icon":
      return iconClip();
    case "draw":
      return drawClip();
    case "select":
      return selectClip();
    case "transform":
      return transformClip();
    case "group":
      return groupClip();
    case "duplicate":
      return duplicateClip();
    case "undo":
      return undoClip();
    case "tools":
      return toolsClip();
    case "zoom-pan":
      return zoomPanClip();
    case "variables-create":
      return variablesCreateClip();
    case "variables-use":
      return variablesUseClip();
    case "variables-combine":
      return variablesCombineClip();
    case "export":
      return exportClip();
    case "share":
      return shareClip();
    case "remix":
      return remixClip();
    case "mcp-token":
      return mcpTokenClip();
  }
}
