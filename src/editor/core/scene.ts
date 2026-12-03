import { withAlpha } from "./color";
import type { ComponentIndex } from "./components/index-components";
import { resolveInstance } from "./components/resolve-instance";
import { isTombstone } from "./components/tombstone";
import {
  getNode,
  type NodeRecord,
  type PageState,
  type StoredNode,
} from "./document";
import { recolorIconSource } from "./icon-source";
import {
  IDENTITY_MATRIX,
  localMatrix,
  multiplyMatrix,
  type Matrix,
} from "./matrix";
import type {
  FontWeight,
  LineCap,
  LineJoin,
  NodeProps,
  TextAlign,
  VerticalAlign,
} from "./types";

export type CornerRadii = readonly [number, number, number, number];

export interface ShadowStyle {
  readonly color: string;
  readonly blur: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

interface RenderBase {
  readonly id: string;
  readonly children: readonly string[];
  readonly world: Matrix;
  readonly width: number;
  readonly height: number;
  readonly opacity: number;
  readonly fill: string | null;
  readonly stroke: string | null;
  readonly strokeWidth: number;
  readonly dash: number;
  readonly radii: CornerRadii;
  readonly shadow: ShadowStyle | null;
}

export interface FrameRenderNode extends RenderBase {
  readonly kind: "FRAME";
}

export interface TextRenderNode extends RenderBase {
  readonly kind: "TEXT";
  readonly text: string;
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly fontWeight: FontWeight;
  readonly align: TextAlign;
  readonly verticalAlign: VerticalAlign;
}

export interface ImageRenderNode extends RenderBase {
  readonly kind: "IMAGE";
  readonly src: string;
}

export interface IconRenderNode extends RenderBase {
  readonly kind: "ICON";
  readonly source: string;
  readonly sourceWidth: number;
  readonly sourceHeight: number;
}

export interface DrawRenderNode extends RenderBase {
  readonly kind: "DRAW";
  readonly points: readonly number[];
  readonly lineCap: LineCap;
  readonly lineJoin: LineJoin;
}

export type RenderNode =
  | FrameRenderNode
  | TextRenderNode
  | ImageRenderNode
  | IconRenderNode
  | DrawRenderNode;

interface RenderInputs {
  readonly node: NodeRecord;
  readonly owner: NodeRecord;
  readonly world: Matrix;
  readonly children: readonly string[];
}

interface BuiltNode {
  readonly render: RenderNode;
  readonly inputs: RenderInputs;
}

export interface Scene {
  readonly pageId: string;
  readonly background: string;
  readonly rootIds: readonly string[];
  readonly nodes: Readonly<Record<string, RenderNode>>;
  readonly inputs: Readonly<Record<string, RenderInputs>>;
}

export interface SceneDiff {
  readonly kind: "reset" | "patch";
  readonly background: string | null;
  readonly rootIds: readonly string[] | null;
  readonly upserts: readonly RenderNode[];
  readonly removes: readonly string[];
}

function radiiOf(props: NodeProps): CornerRadii {
  if (!props.isAllBorderRadius) {
    const radius = props.borderRadius;
    return [radius, radius, radius, radius];
  }
  return [
    props.borderTopLeftRadius,
    props.borderTopRightRadius,
    props.borderBottomRightRadius,
    props.borderBottomLeftRadius,
  ];
}

function shadowOf(props: NodeProps): ShadowStyle | null {
  const isVisible =
    props.shadowOpacity > 0 &&
    (props.shadowBlur > 0 ||
      props.shadowOffsetX !== 0 ||
      props.shadowOffsetY !== 0);
  if (!isVisible) return null;
  return {
    color: withAlpha(props.shadowColor, props.shadowOpacity),
    blur: props.shadowBlur,
    offsetX: props.shadowOffsetX,
    offsetY: props.shadowOffsetY,
  };
}

function strokeOf(props: NodeProps): string | null {
  return props.strokeWidth > 0 ? props.strokeColor : null;
}

type RenderNodeBase = Omit<RenderBase, "fill" | "stroke">;

function baseOf(
  renderId: string,
  node: NodeRecord,
  style: NodeProps,
  world: Matrix,
  children: readonly string[],
): RenderNodeBase {
  return {
    id: renderId,
    children,
    world,
    width: node.props.width,
    height: node.props.height,
    opacity: style.opacity,
    strokeWidth: style.strokeWidth,
    dash: style.dash,
    radii: radiiOf(style),
    shadow: shadowOf(style),
  };
}

function toFrameNode(base: RenderNodeBase, style: NodeProps): RenderNode {
  return {
    ...base,
    kind: "FRAME",
    fill: style.fillColor,
    stroke: strokeOf(style),
  };
}

function toTextNode(base: RenderNodeBase, style: NodeProps): RenderNode {
  return {
    ...base,
    kind: "TEXT",
    fill: style.fillColor,
    stroke: null,
    text: style.text,
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    align: style.align,
    verticalAlign: style.verticalAlign,
  };
}

function toImageNode(base: RenderNodeBase, style: NodeProps): RenderNode {
  return {
    ...base,
    kind: "IMAGE",
    fill: style.fillColor,
    stroke: strokeOf(style),
    src: style.image.src,
  };
}

function toIconNode(base: RenderNodeBase, style: NodeProps): RenderNode {
  return {
    ...base,
    kind: "ICON",
    fill: null,
    stroke: null,
    source: recolorIconSource(
      style.image.src,
      style.strokeColor,
      style.strokeWidth,
    ),
    sourceWidth: style.image.width,
    sourceHeight: style.image.height,
  };
}

function toDrawNode(base: RenderNodeBase, style: NodeProps): RenderNode {
  return {
    ...base,
    kind: "DRAW",
    fill: null,
    stroke: strokeOf(style),
    points: style.points,
    lineCap: style.lineCap,
    lineJoin: style.lineJoin,
  };
}

function toRenderNode(
  renderId: string,
  node: NodeRecord,
  style: NodeProps,
  world: Matrix,
  children: readonly string[],
): RenderNode {
  const base = baseOf(renderId, node, style, world, children);
  switch (node.kind) {
    case "FRAME":
    case "INSTANCE":
      return toFrameNode(base, style);
    case "TEXT":
      return toTextNode(base, style);
    case "IMAGE":
      return toImageNode(base, style);
    case "ICON":
      return toIconNode(base, style);
    case "DRAW":
      return toDrawNode(base, style);
  }
}

function findMirrorSource(
  page: PageState,
  node: NodeRecord,
  trail: readonly string[],
): NodeRecord | null {
  const sourceId = node.props.sourceShapeId;
  if (sourceId === null || trail.includes(sourceId)) return null;
  return getNode(page, sourceId);
}

function hasSameItems<Item>(
  left: readonly Item[],
  right: readonly Item[],
): boolean {
  return (
    left.length === right.length &&
    left.every((item, index) => item === right[index])
  );
}

function hasSameInputs(left: RenderInputs, right: RenderInputs): boolean {
  return (
    left.node === right.node &&
    left.owner === right.owner &&
    hasSameItems(left.world, right.world) &&
    hasSameItems(left.children, right.children)
  );
}

function findReusable(
  previous: Scene | null,
  renderId: string,
  inputs: RenderInputs,
): RenderNode | null {
  if (previous === null || !Object.hasOwn(previous.inputs, renderId)) {
    return null;
  }
  const previousInputs = previous.inputs[renderId];
  if (previousInputs === undefined || !hasSameInputs(previousInputs, inputs)) {
    return null;
  }
  return previous.nodes[renderId] ?? null;
}

interface BuildContext {
  readonly previous: Scene | null;
  readonly components: ComponentIndex;
}

function buildInstance(
  page: PageState,
  context: BuildContext,
  node: StoredNode,
  parentWorld: Matrix,
  prefix: string,
): readonly BuiltNode[] {
  const resolved = resolveInstance(context.components, page, node);
  const resolvedPage: PageState = { ...page, nodes: resolved.nodes };
  const root = getNode(resolvedPage, resolved.rootId);
  if (root === null) return [];
  return buildSubtree(resolvedPage, context, root, parentWorld, prefix, []);
}

function buildChildren(
  page: PageState,
  context: BuildContext,
  owner: Pick<NodeRecord, "children">,
  world: Matrix,
  childPrefix: string,
  childTrail: readonly string[],
): readonly (readonly BuiltNode[])[] {
  const childResults = owner.children.flatMap((childId) => {
    const child = getNode(page, childId);
    if (child === null) return [];
    return [buildSubtree(page, context, child, world, childPrefix, childTrail)];
  });
  return childResults.filter((result) => result.length > 0);
}

function childScope(
  source: NodeRecord | null,
  prefix: string,
  renderId: string,
  trail: readonly string[],
): [string, readonly string[]] {
  return source === null
    ? [prefix, trail]
    : [`${renderId}>`, [...trail, source.id]];
}

function worldOf(
  node: StoredNode,
  style: NodeProps,
  parentWorld: Matrix,
): Matrix {
  return multiplyMatrix(
    parentWorld,
    localMatrix(node.props.x, node.props.y, style.rotation),
  );
}

function inputsOf(
  node: StoredNode,
  owner: NodeRecord,
  world: Matrix,
  visibleResults: readonly (readonly BuiltNode[])[],
): RenderInputs {
  return {
    node,
    owner,
    world,
    children: visibleResults.flatMap(([head]) =>
      head === undefined ? [] : [head.render.id],
    ),
  };
}

function buildSubtree(
  page: PageState,
  context: BuildContext,
  node: StoredNode,
  parentWorld: Matrix,
  prefix: string,
  trail: readonly string[],
): readonly BuiltNode[] {
  if (isTombstone(node)) return [];
  if (node.kind === "INSTANCE") {
    return buildInstance(page, context, node, parentWorld, prefix);
  }
  const source = findMirrorSource(page, node, trail);
  const owner = source ?? node;
  const style = owner.props;
  if (!style.visible) return [];

  const renderId = prefix + node.id;
  const world = worldOf(node, style, parentWorld);
  const visibleResults =
    node.kind === "FRAME"
      ? buildChildren(
          page,
          context,
          owner,
          world,
          ...childScope(source, prefix, renderId, trail),
        )
      : [];

  const inputs = inputsOf(node, owner, world, visibleResults);
  const render =
    findReusable(context.previous, renderId, inputs) ??
    toRenderNode(renderId, node, style, world, inputs.children);

  return [{ render, inputs }, ...visibleResults.flat()];
}

export function buildScene(
  page: PageState,
  previous: Scene | null,
  components: ComponentIndex,
): Scene {
  const context: BuildContext = { previous, components };
  const rootResults = page.rootIds.flatMap((rootId) => {
    const root = getNode(page, rootId);
    if (root === null) return [];
    return [buildSubtree(page, context, root, IDENTITY_MATRIX, "", [])];
  });
  const visibleRoots = rootResults.filter((result) => result.length > 0);
  const built = visibleRoots.flat();
  return {
    pageId: page.id,
    background: page.color,
    rootIds: visibleRoots.flatMap(([head]) =>
      head === undefined ? [] : [head.render.id],
    ),
    nodes: Object.fromEntries(built.map(({ render }) => [render.id, render])),
    inputs: Object.fromEntries(
      built.map(({ render, inputs }) => [render.id, inputs]),
    ),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSameValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return (
      left.length === right.length &&
      left.every((item, index) => isSameValue(item, right[index]))
    );
  }
  if (isRecord(left) && isRecord(right)) {
    const keys = Object.keys(left);
    return (
      keys.length === Object.keys(right).length &&
      keys.every(
        (key) =>
          Object.hasOwn(right, key) && isSameValue(left[key], right[key]),
      )
    );
  }
  return false;
}

export function diffScene(previous: Scene | null, next: Scene): SceneDiff {
  if (previous === null || previous.pageId !== next.pageId) {
    return {
      kind: "reset",
      background: next.background,
      rootIds: next.rootIds,
      upserts: Object.values(next.nodes),
      removes: [],
    };
  }
  return {
    kind: "patch",
    background:
      previous.background === next.background ? null : next.background,
    rootIds: isSameValue(previous.rootIds, next.rootIds) ? null : next.rootIds,
    upserts: Object.values(next.nodes).filter(
      (node) =>
        !Object.hasOwn(previous.nodes, node.id) ||
        (previous.nodes[node.id] !== node &&
          !isSameValue(previous.nodes[node.id], node)),
    ),
    removes: Object.keys(previous.nodes).filter(
      (id) => !Object.hasOwn(next.nodes, id),
    ),
  };
}

export function isEmptyDiff(diff: SceneDiff): boolean {
  return (
    diff.kind === "patch" &&
    diff.background === null &&
    diff.rootIds === null &&
    diff.upserts.length === 0 &&
    diff.removes.length === 0
  );
}
