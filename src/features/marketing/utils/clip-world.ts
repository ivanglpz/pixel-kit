import type { Tool } from "@/editor/ui";
import { lerp, type ScenePoint } from "./clip-scene";

export interface SceneRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export type ClipLayerKind = "frame" | "text" | "image" | "icon" | "path";

export const CLIP_ICONS = [
  "heart",
  "heart-pulse",
  "heart-handshake",
  "star",
  "smile",
  "sun",
  "moon",
  "bell",
  "camera",
  "cloud",
  "house",
  "music",
] as const;

export type ClipIcon = (typeof CLIP_ICONS)[number];

export interface ClipLayer extends SceneRect {
  readonly id: string;
  readonly kind: ClipLayerKind;
  readonly rotation: number;
  readonly fill: string;
  readonly fillVar: string | null;
  readonly radius: number;
  readonly radiusVar: string | null;
  readonly text: string;
  readonly icon: ClipIcon;
  readonly points: readonly ScenePoint[];
  readonly isAutoLayout: boolean;
}

export type ThemeMode = "light" | "dark";

export interface ClipVariable {
  readonly id: string;
  readonly name: string;
  readonly kind: "color" | "number";
  readonly values: Readonly<Record<ThemeMode, string>>;
}

export interface Camera {
  readonly zoom: number;
  readonly x: number;
  readonly y: number;
}

export type ClipPopover =
  | "none"
  | "icons"
  | "fillVariables"
  | "radiusVariables"
  | "profile"
  | "scale";
export type ClipFocus = "none" | "text" | "variable" | "search" | "token";
export type ClipToast = "none" | "exported" | "remixed";
export type ClipCopied = "none" | "link" | "token";
export type ClipScreen = "editor" | "settings" | "public";

export interface EditorWorld {
  readonly screen: ClipScreen;
  readonly tool: Tool;
  readonly layers: readonly ClipLayer[];
  readonly selection: readonly string[];
  readonly marquee: SceneRect | null;
  readonly sidebar: "layers" | "variables";
  readonly variables: readonly ClipVariable[];
  readonly draftVariable: string | null;
  readonly mode: ThemeMode;
  readonly popover: ClipPopover;
  readonly iconQuery: string;
  readonly focus: ClipFocus;
  readonly isShareOpen: boolean;
  readonly isPublic: boolean;
  readonly copied: ClipCopied;
  readonly exportScale: "1x" | "2x";
  readonly toast: ClipToast;
  readonly camera: Camera;
  readonly settingsSection: "profile" | "tokens";
  readonly tokenName: string;
  readonly token: string | null;
  readonly file: ScenePoint | null;
  readonly isSettling: boolean;
}

export const STAGE_PX = { width: 1280, height: 800 } as const;

export const STAGE = {
  appBar: 8,
  sidebarRight: 18.75,
  toolbarRight: 21.875,
  panelLeft: 80,
} as const;

export const CANVAS_CENTER: ScenePoint = { x: 50.9375, y: 54 };

export const UI = {
  sidebarLayers: { x: 2.4, y: 10.25 },
  sidebarAssets: { x: 6.5, y: 10.25 },
  sidebarVariables: { x: 11.2, y: 10.25 },
  newVariable: { x: 17.2, y: 24.5 },
  modeLight: { x: 6.5, y: 19.75 },
  modeDark: { x: 12.3, y: 19.75 },
  fillVariable: { x: 98.1, y: 61.4 },
  radiusVariable: { x: 98.1, y: 46.25 },
  exportScale: { x: 85.3, y: 96.75 },
  exportScaleOption: { x: 85.3, y: 92.25 },
  exportButton: { x: 94.7, y: 96.75 },
  share: { x: 90.5, y: 4 },
  avatar: { x: 97.5, y: 4 },
  profileSettings: { x: 91, y: 15 },
  iconSearch: { x: 35, y: 15 },
  publicSwitch: { x: 64, y: 43 },
  copyLink: { x: 64, y: 53 },
  settingsTokens: { x: 13, y: 58 },
  tokenName: { x: 46, y: 36 },
  createToken: { x: 83, y: 36 },
  copyToken: { x: 84, y: 52 },
  remix: { x: 88, y: 4 },
} as const satisfies Readonly<Record<string, ScenePoint>>;

export const ROTATE_OFFSET = 4;

export function rotationHandlePoint(bounds: SceneRect): ScenePoint {
  return { x: bounds.x + bounds.w / 2, y: bounds.y - ROTATE_OFFSET };
}

const TOOL_ROWS_Y = [11, 17.1, 21.6, 26.1, 30.6, 36.75] as const;

export function toolPoint(index: number): ScenePoint {
  return {
    x: (STAGE.sidebarRight + STAGE.toolbarRight) / 2,
    y: TOOL_ROWS_Y[index] ?? TOOL_ROWS_Y[0],
  };
}

export function variableRowPoint(index: number): ScenePoint {
  return { x: 9.4, y: 28.25 + index * 3.5 };
}

export function swatchPoint(index: number, row: number): ScenePoint {
  return { x: 2.3 + index * 2, y: variableRowPoint(row).y };
}

export function variableOptionPoint(
  anchor: ScenePoint,
  index: number,
): ScenePoint {
  return { x: 90, y: anchor.y + 6 + index * 5 };
}

export function iconCellPoint(index: number): ScenePoint {
  return { x: 26 + (index % 4) * 6, y: 23 + Math.floor(index / 4) * 7 };
}

export const SWATCHES = ["#7c3aed", "#0ea5e9", "#f59e0b", "#f43f5e"] as const;

export const NEUTRAL_FILL = "#e4e4e7";
export const INK_FILL = "#18181b";

export const DEFAULT_CAMERA: Camera = { zoom: 1, x: 0, y: 0 };

export const EMPTY_WORLD: EditorWorld = {
  screen: "editor",
  tool: "MOVE",
  layers: [],
  selection: [],
  marquee: null,
  sidebar: "layers",
  variables: [],
  draftVariable: null,
  mode: "light",
  popover: "none",
  iconQuery: "",
  focus: "none",
  isShareOpen: false,
  isPublic: false,
  copied: "none",
  exportScale: "1x",
  toast: "none",
  camera: DEFAULT_CAMERA,
  settingsSection: "profile",
  tokenName: "",
  token: null,
  file: null,
  isSettling: false,
};

export function makeLayer(
  id: string,
  kind: ClipLayerKind,
  rect: SceneRect,
  overrides: Partial<Omit<ClipLayer, "id" | "kind">> = {},
): ClipLayer {
  return {
    id,
    kind,
    ...rect,
    rotation: 0,
    fill: kind === "text" ? INK_FILL : SWATCHES[0],
    fillVar: null,
    radius: kind === "frame" ? 1 : 0,
    radiusVar: null,
    text: "",
    icon: "heart",
    points: [],
    isAutoLayout: false,
    ...overrides,
  };
}

export function withWorld(
  overrides: Partial<EditorWorld>,
  base: EditorWorld = EMPTY_WORLD,
): EditorWorld {
  return { ...base, ...overrides };
}

export function updateLayer(
  world: EditorWorld,
  id: string,
  patch: Partial<Omit<ClipLayer, "id" | "kind">>,
): EditorWorld {
  return {
    ...world,
    layers: world.layers.map((layer) =>
      layer.id === id ? { ...layer, ...patch } : layer,
    ),
  };
}

export function findLayer(world: EditorWorld, id: string): ClipLayer | null {
  return world.layers.find((layer) => layer.id === id) ?? null;
}

export function addLayer(world: EditorWorld, layer: ClipLayer): EditorWorld {
  return { ...world, layers: [...world.layers, layer], selection: [layer.id] };
}

export function removeLayer(world: EditorWorld, id: string): EditorWorld {
  return {
    ...world,
    layers: world.layers.filter((layer) => layer.id !== id),
    selection: world.selection.filter((selected) => selected !== id),
  };
}

export function rectBetween(from: ScenePoint, to: ScenePoint): SceneRect {
  return {
    x: Math.min(from.x, to.x),
    y: Math.min(from.y, to.y),
    w: Math.abs(to.x - from.x),
    h: Math.abs(to.y - from.y),
  };
}

export function lerpRect(
  from: SceneRect,
  to: SceneRect,
  progress: number,
): SceneRect {
  return {
    x: lerp(from.x, to.x, progress),
    y: lerp(from.y, to.y, progress),
    w: lerp(from.w, to.w, progress),
    h: lerp(from.h, to.h, progress),
  };
}

export function layerCenter(layer: SceneRect): ScenePoint {
  return { x: layer.x + layer.w / 2, y: layer.y + layer.h / 2 };
}

export function selectionBounds(world: EditorWorld): SceneRect | null {
  const layers = world.layers.filter((layer) =>
    world.selection.includes(layer.id),
  );
  if (layers.length === 0) return null;
  const left = Math.min(...layers.map((layer) => layer.x));
  const top = Math.min(...layers.map((layer) => layer.y));
  const right = Math.max(...layers.map((layer) => layer.x + layer.w));
  const bottom = Math.max(...layers.map((layer) => layer.y + layer.h));
  return { x: left, y: top, w: right - left, h: bottom - top };
}

export function resolveFill(world: EditorWorld, layer: ClipLayer): string {
  const variable =
    world.variables.find((entry) => entry.id === layer.fillVar) ?? null;
  return variable === null ? layer.fill : variable.values[world.mode];
}

export function resolveRadius(world: EditorWorld, layer: ClipLayer): number {
  const variable =
    world.variables.find((entry) => entry.id === layer.radiusVar) ?? null;
  return variable === null ? layer.radius : Number(variable.values[world.mode]);
}
