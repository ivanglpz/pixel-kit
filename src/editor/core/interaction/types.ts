import type { Point, Tool } from "../types";

export type CreateTool = Exclude<Tool, "MOVE">;

export interface MarqueeInteraction {
  readonly kind: "marquee";
  readonly origin: Point;
  readonly current: Point;
  readonly isAdditive: boolean;
}

export interface DragInteraction {
  readonly kind: "drag";
  readonly origin: Point;
  readonly current: Point;
  readonly hitId: string;
  readonly nodeIds: readonly string[];
  readonly isCopy: boolean;
  readonly collapsesOnClick: boolean;
  readonly hasMoved: boolean;
  readonly dropTargetId: string | null;
}

export const RESIZE_HANDLES = [
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
  "nw",
] as const;
export type ResizeHandle = (typeof RESIZE_HANDLES)[number];
export type TransformHandle = ResizeHandle | "rotate";

export interface TransformInteraction {
  readonly kind: "transform";
  readonly handle: TransformHandle;
  readonly origin: Point;
  readonly current: Point;
  readonly nodeIds: readonly string[];
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly hasMoved: boolean;
}

export interface TextEditInteraction {
  readonly kind: "text-edit";
  readonly nodeId: string;
}

export interface CreateInteraction {
  readonly kind: "create";
  readonly tool: CreateTool;
  readonly origin: Point;
  readonly current: Point;
  readonly points: readonly number[];
}

export type Interaction =
  | { readonly kind: "idle" }
  | MarqueeInteraction
  | DragInteraction
  | TransformInteraction
  | TextEditInteraction
  | CreateInteraction;

export const IDLE_INTERACTION: Interaction = { kind: "idle" };
