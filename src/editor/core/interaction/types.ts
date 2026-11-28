import type { Point, Tool } from "../types";

export type CreateTool = Exclude<Tool, "MOVE">;

export type Interaction =
  | { readonly kind: "idle" }
  | {
      readonly kind: "marquee";
      readonly origin: Point;
      readonly current: Point;
      readonly isAdditive: boolean;
    }
  | {
      readonly kind: "drag";
      readonly origin: Point;
      readonly current: Point;
      readonly nodeIds: readonly string[];
      readonly isCopy: boolean;
      readonly hasMoved: boolean;
      readonly dropTargetId: string | null;
    }
  | {
      readonly kind: "create";
      readonly tool: CreateTool;
      readonly origin: Point;
      readonly current: Point;
      readonly points: readonly number[];
    };

export const IDLE_INTERACTION: Interaction = { kind: "idle" };
