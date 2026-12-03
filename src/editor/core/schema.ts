import {
  readComponentRole,
  readInstanceRef,
  readPageRole,
} from "./components/parse";
import { pagesSchemaVersion } from "./components/version";
import { DEFAULT_NODE_PROPS } from "./factory";
import {
  CURRENT_SCHEMA_VERSION,
  migrateProject,
  PROJECT_MODE,
} from "./migrations";
import {
  ALIGN_ITEMS,
  FLEX_DIRECTIONS,
  FLEX_WRAPS,
  FONT_WEIGHTS,
  JUSTIFY_CONTENTS,
  LINE_CAPS,
  LINE_JOINS,
  NODE_KINDS,
  TEXT_ALIGNS,
  VERTICAL_ALIGNS,
  type ImageRef,
  type NodeKind,
  type NodeProps,
  type NodeTree,
  type PageData,
  type Point,
  type ProjectDocument,
  type Viewport,
} from "./types";
import { readBindings } from "./variables/parse";

export type JsonRecord = Readonly<Record<string, unknown>>;

export type DroppedReason =
  | "not-an-object"
  | "missing-state"
  | "missing-id"
  | "unknown-tool";

export interface DroppedNode {
  readonly path: string;
  readonly id: string | null;
  readonly reason: DroppedReason;
}

export type InvalidReason =
  | "malformed-json"
  | "not-an-object"
  | "unsupported-version";

export type ParseResult =
  | {
      readonly kind: "ok";
      readonly project: ProjectDocument;
      readonly dropped: readonly DroppedNode[];
    }
  | { readonly kind: "invalid"; readonly reason: InvalidReason };

interface ParsedNode {
  readonly node: NodeTree | null;
  readonly dropped: readonly DroppedNode[];
}

interface ParsedPage {
  readonly page: PageData | null;
  readonly dropped: readonly DroppedNode[];
}

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function readString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

export function readNullableString(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

export function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function readOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return allowed.find((option) => option === value) ?? fallback;
}

function readPoints(value: unknown): readonly number[] {
  if (!Array.isArray(value)) return DEFAULT_NODE_PROPS.points;
  return value.filter(
    (item): item is number => typeof item === "number" && Number.isFinite(item),
  );
}

function readImage(value: unknown): ImageRef {
  const fallback = DEFAULT_NODE_PROPS.image;
  if (!isRecord(value)) return fallback;
  return {
    src: readString(value.src, fallback.src),
    width: readNumber(value.width, fallback.width),
    height: readNumber(value.height, fallback.height),
    name: readString(value.name, fallback.name),
  };
}

export function readPoint(value: unknown, fallback: Point): Point {
  if (!isRecord(value)) return fallback;
  return {
    x: readNumber(value.x, fallback.x),
    y: readNumber(value.y, fallback.y),
  };
}

function readViewport(value: unknown): Viewport {
  const record = isRecord(value) ? value : {};
  return {
    scale: readPoint(record.SCALE, { x: 1, y: 1 }),
    position: readPoint(record.POSITION, { x: 0, y: 0 }),
  };
}

function readKind(value: unknown): NodeKind | null {
  return NODE_KINDS.find((kind) => kind === value) ?? null;
}

type GeometryProps = Pick<
  NodeProps,
  | "label"
  | "isComponent"
  | "sourceShapeId"
  | "x"
  | "y"
  | "copyX"
  | "copyY"
  | "offsetX"
  | "offsetY"
  | "offsetCopyX"
  | "offsetCopyY"
  | "rotation"
  | "width"
  | "height"
>;

function parseGeometryProps(state: JsonRecord): GeometryProps {
  const d = DEFAULT_NODE_PROPS;
  return {
    label: readString(state.label, d.label),
    isComponent: readBoolean(state.isComponent, d.isComponent),
    sourceShapeId: readNullableString(state.sourceShapeId),
    x: readNumber(state.x, d.x),
    y: readNumber(state.y, d.y),
    copyX: readNumber(state.copyX, d.copyX),
    copyY: readNumber(state.copyY, d.copyY),
    offsetX: readNumber(state.offsetX, d.offsetX),
    offsetY: readNumber(state.offsetY, d.offsetY),
    offsetCopyX: readNumber(state.offsetCopyX, d.offsetCopyX),
    offsetCopyY: readNumber(state.offsetCopyY, d.offsetCopyY),
    rotation: readNumber(state.rotation, d.rotation),
    width: readNumber(state.width, d.width),
    height: readNumber(state.height, d.height),
  };
}

type PaintProps = Pick<
  NodeProps,
  | "points"
  | "image"
  | "visible"
  | "isLocked"
  | "opacity"
  | "fillColor"
  | "strokeColor"
  | "strokeWidth"
  | "lineCap"
  | "lineJoin"
  | "dash"
>;

function parsePaintProps(state: JsonRecord): PaintProps {
  const d = DEFAULT_NODE_PROPS;
  return {
    points: readPoints(state.points),
    image: readImage(state.image),
    visible: readBoolean(state.visible, d.visible),
    isLocked: readBoolean(state.isLocked, d.isLocked),
    opacity: readNumber(state.opacity, d.opacity),
    fillColor: readString(state.fillColor, d.fillColor),
    strokeColor: readString(state.strokeColor, d.strokeColor),
    strokeWidth: readNumber(state.strokeWidth, d.strokeWidth),
    lineCap: readOneOf(state.lineCap, LINE_CAPS, d.lineCap),
    lineJoin: readOneOf(state.lineJoin, LINE_JOINS, d.lineJoin),
    dash: readNumber(state.dash, d.dash),
  };
}

type ShadowProps = Pick<
  NodeProps,
  | "shadowColor"
  | "shadowBlur"
  | "shadowOffsetX"
  | "shadowOffsetY"
  | "shadowOpacity"
>;

function parseShadowProps(state: JsonRecord): ShadowProps {
  const d = DEFAULT_NODE_PROPS;
  return {
    shadowColor: readString(state.shadowColor, d.shadowColor),
    shadowBlur: readNumber(state.shadowBlur, d.shadowBlur),
    shadowOffsetX: readNumber(state.shadowOffsetX, d.shadowOffsetX),
    shadowOffsetY: readNumber(state.shadowOffsetY, d.shadowOffsetY),
    shadowOpacity: readNumber(state.shadowOpacity, d.shadowOpacity),
  };
}

type TextProps = Pick<
  NodeProps,
  | "text"
  | "fontFamily"
  | "fontSize"
  | "fontStyle"
  | "fontWeight"
  | "textDecoration"
  | "align"
  | "verticalAlign"
>;

function parseTextProps(state: JsonRecord): TextProps {
  const d = DEFAULT_NODE_PROPS;
  return {
    text: readString(state.text, d.text),
    fontFamily: readString(state.fontFamily, d.fontFamily),
    fontSize: readNumber(state.fontSize, d.fontSize),
    fontStyle: readString(state.fontStyle, d.fontStyle),
    fontWeight: readOneOf(state.fontWeight, FONT_WEIGHTS, d.fontWeight),
    textDecoration: readString(state.textDecoration, d.textDecoration),
    align: readOneOf(state.align, TEXT_ALIGNS, d.align),
    verticalAlign: readOneOf(
      state.verticalAlign,
      VERTICAL_ALIGNS,
      d.verticalAlign,
    ),
  };
}

type LayoutProps = Pick<
  NodeProps,
  | "isLayout"
  | "flexDirection"
  | "justifyContent"
  | "alignItems"
  | "flexWrap"
  | "gap"
  | "fillContainerWidth"
  | "fillContainerHeight"
>;

function parseLayoutProps(state: JsonRecord): LayoutProps {
  const d = DEFAULT_NODE_PROPS;
  return {
    isLayout: readBoolean(state.isLayout, d.isLayout),
    flexDirection: readOneOf(
      state.flexDirection,
      FLEX_DIRECTIONS,
      d.flexDirection,
    ),
    justifyContent: readOneOf(
      state.justifyContent,
      JUSTIFY_CONTENTS,
      d.justifyContent,
    ),
    alignItems: readOneOf(state.alignItems, ALIGN_ITEMS, d.alignItems),
    flexWrap: readOneOf(state.flexWrap, FLEX_WRAPS, d.flexWrap),
    gap: readNumber(state.gap, d.gap),
    fillContainerWidth: readBoolean(
      state.fillContainerWidth,
      d.fillContainerWidth,
    ),
    fillContainerHeight: readBoolean(
      state.fillContainerHeight,
      d.fillContainerHeight,
    ),
  };
}

type RadiusProps = Pick<
  NodeProps,
  | "borderRadius"
  | "isAllBorderRadius"
  | "borderTopLeftRadius"
  | "borderTopRightRadius"
  | "borderBottomRightRadius"
  | "borderBottomLeftRadius"
>;

function parseRadiusProps(state: JsonRecord): RadiusProps {
  const d = DEFAULT_NODE_PROPS;
  return {
    borderRadius: readNumber(state.borderRadius, d.borderRadius),
    isAllBorderRadius: readBoolean(
      state.isAllBorderRadius,
      d.isAllBorderRadius,
    ),
    borderTopLeftRadius: readNumber(
      state.borderTopLeftRadius,
      d.borderTopLeftRadius,
    ),
    borderTopRightRadius: readNumber(
      state.borderTopRightRadius,
      d.borderTopRightRadius,
    ),
    borderBottomRightRadius: readNumber(
      state.borderBottomRightRadius,
      d.borderBottomRightRadius,
    ),
    borderBottomLeftRadius: readNumber(
      state.borderBottomLeftRadius,
      d.borderBottomLeftRadius,
    ),
  };
}

type SpacingProps = Pick<
  NodeProps,
  | "minWidth"
  | "minHeight"
  | "maxWidth"
  | "maxHeight"
  | "isAllPadding"
  | "paddingTop"
  | "paddingRight"
  | "paddingBottom"
  | "paddingLeft"
  | "padding"
  | "bindings"
  | "component"
  | "instance"
>;

function parseSpacingProps(state: JsonRecord): SpacingProps {
  const d = DEFAULT_NODE_PROPS;
  return {
    minWidth: readNumber(state.minWidth, d.minWidth),
    minHeight: readNumber(state.minHeight, d.minHeight),
    maxWidth: readNumber(state.maxWidth, d.maxWidth),
    maxHeight: readNumber(state.maxHeight, d.maxHeight),
    isAllPadding: readBoolean(state.isAllPadding, d.isAllPadding),
    paddingTop: readNumber(state.paddingTop, d.paddingTop),
    paddingRight: readNumber(state.paddingRight, d.paddingRight),
    paddingBottom: readNumber(state.paddingBottom, d.paddingBottom),
    paddingLeft: readNumber(state.paddingLeft, d.paddingLeft),
    padding: readNumber(state.padding, d.padding),
    bindings: readBindings(state.bindings),
    component: readComponentRole(state.component),
    instance: readInstanceRef(state.instance),
  };
}

export function parseNodeProps(state: JsonRecord): NodeProps {
  return {
    ...parseGeometryProps(state),
    ...parsePaintProps(state),
    ...parseShadowProps(state),
    ...parseTextProps(state),
    ...parseLayoutProps(state),
    ...parseRadiusProps(state),
    ...parseSpacingProps(state),
  };
}

function droppedNode(
  path: string,
  id: string | null,
  reason: DroppedReason,
): ParsedNode {
  return { node: null, dropped: [{ path, id, reason }] };
}

function parseNode(
  raw: unknown,
  parentId: string | null,
  path: string,
): ParsedNode {
  if (!isRecord(raw)) return droppedNode(path, null, "not-an-object");
  const state = raw.state;
  if (!isRecord(state)) {
    return droppedNode(path, readNullableString(raw.id), "missing-state");
  }
  const id = readNullableString(state.id) ?? readNullableString(raw.id);
  if (id === null) return droppedNode(path, null, "missing-id");
  const kind = readKind(state.tool);
  if (kind === null) return droppedNode(path, id, "unknown-tool");

  const rawChildren = Array.isArray(state.children) ? state.children : [];
  const parsedChildren = rawChildren.map((child, index) =>
    parseNode(child, id, `${path}.children[${index}]`),
  );

  return {
    node: {
      id,
      kind,
      parentId,
      props: parseNodeProps(state),
      children: parsedChildren.flatMap((child) =>
        child.node === null ? [] : [child.node],
      ),
    },
    dropped: parsedChildren.flatMap((child) => child.dropped),
  };
}

function parsePage(raw: unknown, index: number): ParsedPage {
  const path = `pages[${index}]`;
  if (!isRecord(raw)) {
    return {
      page: null,
      dropped: [{ path, id: null, reason: "not-an-object" }],
    };
  }
  const id = readNullableString(raw.id);
  if (id === null) {
    return { page: null, dropped: [{ path, id: null, reason: "missing-id" }] };
  }

  const shapes = isRecord(raw.SHAPES) ? raw.SHAPES : {};
  const rawRoots = Array.isArray(shapes.LIST) ? shapes.LIST : [];
  const parsedRoots = rawRoots.map((root, rootIndex) =>
    parseNode(root, null, `${path}.roots[${rootIndex}]`),
  );

  return {
    page: {
      id,
      name: readString(raw.name, "Page"),
      color: readString(raw.color, "#ffffff"),
      isVisible: readBoolean(raw.isVisible, true),
      viewport: readViewport(raw.VIEWPORT),
      variableModeId: readNullableString(raw.variableModeId),
      role: readPageRole(raw.role),
      roots: parsedRoots.flatMap((root) =>
        root.node === null ? [] : [root.node],
      ),
    },
    dropped: parsedRoots.flatMap((root) => root.dropped),
  };
}

function readSchemaVersion(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1
    ? value
    : 1;
}

export function parseProjectDocument(raw: unknown): ParseResult {
  if (!isRecord(raw)) return { kind: "invalid", reason: "not-an-object" };

  const schemaVersion = readSchemaVersion(raw.schemaVersion);
  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    return { kind: "invalid", reason: "unsupported-version" };
  }

  const migrated = migrateProject(raw, schemaVersion);
  const modeData = isRecord(migrated[PROJECT_MODE])
    ? migrated[PROJECT_MODE]
    : {};
  const rawPages = Array.isArray(modeData.LIST) ? modeData.LIST : [];
  const parsedPages = rawPages.map(parsePage);
  const pages = parsedPages.flatMap((parsed) =>
    parsed.page === null ? [] : [parsed.page],
  );

  const selectedId = readNullableString(modeData.ID);
  const hasSelected = pages.some((page) => page.id === selectedId);

  return {
    kind: "ok",
    project: {
      schemaVersion: pagesSchemaVersion(pages),
      pages,
      currentPageId: hasSelected ? selectedId : (pages[0]?.id ?? null),
    },
    dropped: parsedPages.flatMap((parsed) => parsed.dropped),
  };
}

function parseJson(
  text: string,
): { readonly ok: true; readonly value: unknown } | { readonly ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

export function parseProjectJson(text: string): ParseResult {
  const parsed = parseJson(text);
  if (!parsed.ok) return { kind: "invalid", reason: "malformed-json" };
  return parseProjectDocument(parsed.value);
}
