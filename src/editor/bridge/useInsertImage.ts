import type { ImageRef, Point } from "../core/types";
import { useCore } from "./CoreContext";
import {
  applyImageFill,
  insertImageAt,
  insertImageAtViewCenter,
} from "./insert-image";

export function useInsertImage() {
  const core = useCore();

  return {
    insertAtCenter: (image: ImageRef) => insertImageAtViewCenter(core, image),
    insertAt: (image: ImageRef, at: Point) => insertImageAt(core, image, at),
    applyFill: (image: ImageRef) => applyImageFill(core, image),
  };
}
