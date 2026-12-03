import { ASSET_DRAG_MIME, encodeAssetDrag } from "../core/asset-drag";
import type { ImageRef } from "../core/types";

export function writeAssetDrag(dataTransfer: DataTransfer, image: ImageRef) {
  dataTransfer.setData(ASSET_DRAG_MIME, encodeAssetDrag(image));
  Object.assign(dataTransfer, { effectAllowed: "copy" });
}
