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
  | CreateInteraction;

export const IDLE_INTERACTION: Interaction = { kind: "idle" };
