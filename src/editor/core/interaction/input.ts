import type { Point } from "../types";

export interface PointerInput {
  readonly point: Point;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}
