import { cssFontWeight } from "../fonts/resolve-font";
import type {
  CornerRadii,
  DrawRenderNode,
  IconRenderNode,
  ImageRenderNode,
  RenderNode,
  Scene,
  ShadowStyle,
  TextRenderNode,
} from "../scene";
import { cssFamily, num, px, safeColor } from "./format";
import { parseIconSvg } from "./svg";
import type { Attribute, Declaration, Markup } from "./types";

const LINE_HEIGHT = "1.45";
const PLACEHOLDER_FILL = "#d4d4d8";

const JUSTIFY_BY_VERTICAL_ALIGN = {
  top: "flex-start",
  middle: "center",
  bottom: "flex-end",
} as const;

export interface Placement {
  readonly kind: "flow" | "absolute";
  readonly left: number;
  readonly top: number;
}

interface NodeLookup {
  readonly scene: Scene;
  readonly isRoot: boolean;
}

function lookupNode(scene: Scene, id: string): RenderNode | null {
  return Object.hasOwn(scene.nodes, id) ? (scene.nodes[id] ?? null) : null;
}

function layerOf(scene: Scene, id: string): string {
  const inputs = Object.hasOwn(scene.inputs, id) ? scene.inputs[id] : undefined;
  return inputs === undefined ? id : inputs.node.props.label;
}

function localOf(
  scene: Scene,
  id: string,
): { readonly x: number; readonly y: number; readonly rotation: number } {
  const inputs = Object.hasOwn(scene.inputs, id) ? scene.inputs[id] : undefined;
  return inputs === undefined
    ? { x: 0, y: 0, rotation: 0 }
    : {
        x: inputs.node.props.x,
        y: inputs.node.props.y,
        rotation: inputs.owner.props.rotation,
      };
}

function placementDeclarations(placement: Placement): readonly Declaration[] {
  return placement.kind === "flow"
    ? [["position", "relative"]]
    : [
        ["position", "absolute"],
        ["left", px(placement.left)],
        ["top", px(placement.top)],
      ];
}

function sizeDeclarations(node: RenderNode): readonly Declaration[] {
  return [
    ["width", px(node.width)],
    ["height", px(node.height)],
  ];
}

function rotationDeclarations(rotation: number): readonly Declaration[] {
  return rotation === 0
    ? []
    : [
        ["transform-origin", "top left"],
        ["transform", `rotate(${num(rotation)}deg)`],
      ];
}

function opacityDeclarations(node: RenderNode): readonly Declaration[] {
  return node.opacity < 1 ? [["opacity", num(node.opacity)]] : [];
}

function radiusDeclarations(radii: CornerRadii): readonly Declaration[] {
  if (radii.every((radius) => radius === 0)) return [];
  const [first] = radii;
  const value = radii.every((radius) => radius === first)
    ? px(radii[0])
    : radii.map(px).join(" ");
  return [["border-radius", value]];
}

function shadowValue(shadow: ShadowStyle): string | null {
  const color = safeColor(shadow.color);
  return color === null
    ? null
    : `${px(shadow.offsetX)} ${px(shadow.offsetY)} ${px(shadow.blur)} ${color}`;
}

function boxShadowDeclarations(node: RenderNode): readonly Declaration[] {
  const value = node.shadow === null ? null : shadowValue(node.shadow);
  return value === null ? [] : [["box-shadow", value]];
}

function dropShadowDeclarations(node: RenderNode): readonly Declaration[] {
  const value = node.shadow === null ? null : shadowValue(node.shadow);
  return value === null ? [] : [["filter", `drop-shadow(${value})`]];
}

function textShadowDeclarations(node: RenderNode): readonly Declaration[] {
  const value = node.shadow === null ? null : shadowValue(node.shadow);
  return value === null ? [] : [["text-shadow", value]];
}

function fillDeclarations(node: RenderNode): readonly Declaration[] {
  const color = safeColor(node.fill);
  return color === null ? [] : [["background-color", color]];
}

function borderDeclarations(node: RenderNode): readonly Declaration[] {
  const color = safeColor(node.stroke);
  if (color === null || node.strokeWidth <= 0) return [];
  return [
    ["box-sizing", "border-box"],
    ["border-width", px(node.strokeWidth)],
    ["border-style", node.dash > 0 ? "dashed" : "solid"],
    ["border-color", color],
  ];
}

function layerAttribute(scene: Scene, id: string): Attribute {
  return ["data-layer", layerOf(scene, id)];
}

function frameMarkup(
  lookup: NodeLookup,
  node: RenderNode,
  placement: Placement,
  children: readonly Markup[],
): Markup {
  const local = localOf(lookup.scene, node.id);
  return {
    tag: "div",
    attributes: [layerAttribute(lookup.scene, node.id)],
    declarations: [
      ...placementDeclarations(placement),
      ...sizeDeclarations(node),
      ...rotationDeclarations(local.rotation),
      ...opacityDeclarations(node),
      ...fillDeclarations(node),
      ...borderDeclarations(node),
      ...radiusDeclarations(node.radii),
      ...boxShadowDeclarations(node),
    ],
    body:
      children.length === 0
        ? { kind: "empty" }
        : { kind: "children", children },
    warnings: [],
  };
}

function textMarkup(
  lookup: NodeLookup,
  node: TextRenderNode,
  placement: Placement,
): Markup {
  const local = localOf(lookup.scene, node.id);
  const color = safeColor(node.fill);
  return {
    tag: "div",
    attributes: [layerAttribute(lookup.scene, node.id)],
    declarations: [
      ...placementDeclarations(placement),
      ...sizeDeclarations(node),
      ...rotationDeclarations(local.rotation),
      ...opacityDeclarations(node),
      ["display", "flex"],
      ["flex-direction", "column"],
      ["justify-content", JUSTIFY_BY_VERTICAL_ALIGN[node.verticalAlign]],
      ["text-align", node.align],
      ...(color === null ? [] : ([["color", color]] as const)),
      ["font-family", cssFamily(node.fontFamily)],
      ["font-size", px(node.fontSize)],
      ["font-weight", String(cssFontWeight(node.fontFamily, node.fontWeight))],
      ["line-height", LINE_HEIGHT],
      ["white-space", "pre-wrap"],
      ["overflow-wrap", "break-word"],
      ["overflow", "hidden"],
      ...textShadowDeclarations(node),
    ],
    body: { kind: "text", text: node.text },
    warnings: [],
  };
}

function imageBoxDeclarations(
  lookup: NodeLookup,
  node: ImageRenderNode,
  placement: Placement,
): readonly Declaration[] {
  const local = localOf(lookup.scene, node.id);
  return [
    ...placementDeclarations(placement),
    ...sizeDeclarations(node),
    ...rotationDeclarations(local.rotation),
    ...opacityDeclarations(node),
    ...borderDeclarations(node),
    ...radiusDeclarations(node.radii),
    ...boxShadowDeclarations(node),
  ];
}

function imageMarkup(
  lookup: NodeLookup,
  node: ImageRenderNode,
  placement: Placement,
): Markup {
  const label = layerOf(lookup.scene, node.id);
  const layer = layerAttribute(lookup.scene, node.id);
  const common = imageBoxDeclarations(lookup, node, placement);
  if (node.src === "") {
    return {
      tag: "div",
      attributes: [layer],
      declarations: [...common, ["background-color", PLACEHOLDER_FILL]],
      body: { kind: "empty" },
      warnings: [`image "${label}" has no source and exports as a gray box`],
    };
  }
  return {
    tag: "img",
    attributes: [layer, ["src", node.src], ["alt", label]],
    declarations: [
      ...common,
      ...fillDeclarations(node),
      ["display", "block"],
      ["max-width", "none"],
      ["object-fit", "cover"],
    ],
    body: { kind: "empty" },
    warnings: [],
  };
}

function iconBoxDeclarations(
  node: RenderNode,
  placement: Placement,
  rotation: number,
): readonly Declaration[] {
  return [
    ...placementDeclarations(placement),
    ...sizeDeclarations(node),
    ...rotationDeclarations(rotation),
    ...opacityDeclarations(node),
    ...dropShadowDeclarations(node),
  ];
}

function iconMarkup(
  lookup: NodeLookup,
  node: IconRenderNode,
  placement: Placement,
): Markup {
  const local = localOf(lookup.scene, node.id);
  const label = layerOf(lookup.scene, node.id);
  const declarations = iconBoxDeclarations(node, placement, local.rotation);
  const layer = layerAttribute(lookup.scene, node.id);
  const svg = parseIconSvg(node.source);
  if (svg === null) {
    return {
      tag: "img",
      attributes: [layer, ["src", node.source], ["alt", label]],
      declarations: [
        ...declarations,
        ["display", "block"],
        ["max-width", "none"],
      ],
      body: { kind: "empty" },
      warnings: [
        `icon "${label}" is not a plain SVG and exports as an image tag`,
      ],
    };
  }
  return {
    ...svg,
    attributes: [layer, ...svg.attributes],
    declarations: [
      ...declarations,
      ["display", "block"],
      ["max-width", "none"],
    ],
  };
}

function pointsOf(points: readonly number[]): string {
  return points
    .flatMap((x, index) => {
      const y = points[index + 1];
      return index % 2 === 0 && y !== undefined ? [`${num(x)},${num(y)}`] : [];
    })
    .join(" ");
}

function dashAttributes(node: DrawRenderNode): readonly Attribute[] {
  return node.dash > 0
    ? [["stroke-dasharray", `${num(node.dash)} ${num(node.dash)}`]]
    : [];
}

function drawLine(node: DrawRenderNode): Markup {
  return {
    tag: "polyline",
    attributes: [
      ["points", pointsOf(node.points)],
      ["fill", "none"],
      ["stroke", safeColor(node.stroke) ?? "none"],
      ["stroke-width", num(node.strokeWidth)],
      ["stroke-linecap", node.lineCap],
      ["stroke-linejoin", node.lineJoin],
      ...dashAttributes(node),
    ],
    declarations: [],
    body: { kind: "empty" },
    warnings: [],
  };
}

function drawMarkup(
  lookup: NodeLookup,
  node: DrawRenderNode,
  placement: Placement,
): Markup {
  const local = localOf(lookup.scene, node.id);
  const width = Math.max(node.width, 1);
  const height = Math.max(node.height, 1);
  return {
    tag: "svg",
    attributes: [
      layerAttribute(lookup.scene, node.id),
      ["xmlns", "http://www.w3.org/2000/svg"],
      ["viewBox", `0 0 ${num(width)} ${num(height)}`],
    ],
    declarations: [
      ...placementDeclarations(placement),
      ["width", px(width)],
      ["height", px(height)],
      ...rotationDeclarations(local.rotation),
      ...opacityDeclarations(node),
      ...dropShadowDeclarations(node),
      ["display", "block"],
      ["overflow", "visible"],
    ],
    body: { kind: "children", children: [drawLine(node)] },
    warnings: [],
  };
}

function childPlacement(scene: Scene, id: string): Placement {
  const local = localOf(scene, id);
  return { kind: "absolute", left: local.x, top: local.y };
}

function childrenOf(scene: Scene, node: RenderNode): readonly Markup[] {
  return node.children.flatMap((childId) => {
    const markup = nodeMarkup(scene, childId, childPlacement(scene, childId));
    return markup === null ? [] : [markup];
  });
}

export function nodeMarkup(
  scene: Scene,
  id: string,
  placement: Placement,
): Markup | null {
  const node = lookupNode(scene, id);
  if (node === null) return null;
  const lookup: NodeLookup = { scene, isRoot: placement.kind === "flow" };
  switch (node.kind) {
    case "FRAME":
      return frameMarkup(lookup, node, placement, childrenOf(scene, node));
    case "TEXT":
      return textMarkup(lookup, node, placement);
    case "IMAGE":
      return imageMarkup(lookup, node, placement);
    case "ICON":
      return iconMarkup(lookup, node, placement);
    case "DRAW":
      return drawMarkup(lookup, node, placement);
  }
}
