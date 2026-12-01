import type {
  ComponentRole,
  InstanceRef,
  PageRole,
} from "./components/types";
import type { VariableBinding } from "./variables/types";

export const NODE_KINDS = [
  "FRAME",
  "TEXT",
  "IMAGE",
  "ICON",
  "DRAW",
  "INSTANCE",
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export const JUSTIFY_CONTENTS = [
  "flex-start",
  "center",
  "flex-end",
  "space-between",
  "space-around",
] as const;
export type JustifyContent = (typeof JUSTIFY_CONTENTS)[number];

export const ALIGN_ITEMS = ["flex-start", "center", "flex-end"] as const;
export type AlignItems = (typeof ALIGN_ITEMS)[number];

export const FLEX_DIRECTIONS = ["row", "column"] as const;
export type FlexDirection = (typeof FLEX_DIRECTIONS)[number];

export const FLEX_WRAPS = ["nowrap", "wrap"] as const;
export type FlexWrap = (typeof FLEX_WRAPS)[number];

export const FONT_WEIGHTS = [
  "bold",
  "normal",
  "lighter",
  "bolder",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
] as const;
export type FontWeight = (typeof FONT_WEIGHTS)[number];

export const TEXT_ALIGNS = ["left", "center", "right", "justify"] as const;
export type TextAlign = (typeof TEXT_ALIGNS)[number];

export const VERTICAL_ALIGNS = ["top", "middle", "bottom"] as const;
export type VerticalAlign = (typeof VERTICAL_ALIGNS)[number];

export const LINE_CAPS = ["butt", "round", "square"] as const;
export type LineCap = (typeof LINE_CAPS)[number];

export const LINE_JOINS = ["round", "bevel", "miter"] as const;
export type LineJoin = (typeof LINE_JOINS)[number];

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Viewport {
  readonly scale: Point;
  readonly position: Point;
}

export interface ImageRef {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly name: string;
}

export interface NodeProps {
  readonly label: string;
  readonly isComponent: boolean;
  readonly sourceShapeId: string | null;
  readonly x: number;
  readonly y: number;
  readonly copyX: number;
  readonly copyY: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly offsetCopyX: number;
  readonly offsetCopyY: number;
  readonly rotation: number;
  readonly width: number;
  readonly height: number;
  readonly points: readonly number[];
  readonly image: ImageRef;
  readonly visible: boolean;
  readonly isLocked: boolean;
  readonly opacity: number;
  readonly fillColor: string;
  readonly strokeColor: string;
  readonly strokeWidth: number;
  readonly lineCap: LineCap;
  readonly lineJoin: LineJoin;
  readonly dash: number;
  readonly shadowColor: string;
  readonly shadowBlur: number;
  readonly shadowOffsetX: number;
  readonly shadowOffsetY: number;
  readonly shadowOpacity: number;
  readonly text: string;
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly fontStyle: string;
  readonly fontWeight: FontWeight;
  readonly textDecoration: string;
  readonly align: TextAlign;
  readonly verticalAlign: VerticalAlign;
  readonly isLayout: boolean;
  readonly flexDirection: FlexDirection;
  readonly justifyContent: JustifyContent;
  readonly alignItems: AlignItems;
  readonly flexWrap: FlexWrap;
  readonly gap: number;
  readonly fillContainerWidth: boolean;
  readonly fillContainerHeight: boolean;
  readonly borderRadius: number;
  readonly isAllBorderRadius: boolean;
  readonly borderTopLeftRadius: number;
  readonly borderTopRightRadius: number;
  readonly borderBottomRightRadius: number;
  readonly borderBottomLeftRadius: number;
  readonly minWidth: number;
  readonly minHeight: number;
  readonly maxWidth: number;
  readonly maxHeight: number;
  readonly isAllPadding: boolean;
  readonly paddingTop: number;
  readonly paddingRight: number;
  readonly paddingBottom: number;
  readonly paddingLeft: number;
  readonly padding: number;
  readonly bindings: readonly VariableBinding[];
  readonly component: ComponentRole | null;
  readonly instance: InstanceRef | null;
}

export interface NodeData {
  readonly id: string;
  readonly kind: NodeKind;
  readonly parentId: string | null;
  readonly props: NodeProps;
}

export interface NodeTree extends NodeData {
  readonly children: readonly NodeTree[];
}

export interface PageData {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly isVisible: boolean;
  readonly viewport: Viewport;
  readonly variableModeId: string | null;
  readonly role: PageRole;
  readonly roots: readonly NodeTree[];
}

export interface ProjectDocument {
  readonly schemaVersion: number;
  readonly pages: readonly PageData[];
  readonly currentPageId: string | null;
}

export const TOOLS = [
  "MOVE",
  "FRAME",
  "IMAGE",
  "TEXT",
  "ICON",
  "DRAW",
] as const;
export type Tool = (typeof TOOLS)[number];

export type DrawConfig = Pick<
  NodeProps,
  | "strokeColor"
  | "strokeWidth"
  | "lineCap"
  | "lineJoin"
  | "dash"
  | "shadowColor"
  | "shadowBlur"
  | "shadowOffsetX"
  | "shadowOffsetY"
  | "shadowOpacity"
>;
