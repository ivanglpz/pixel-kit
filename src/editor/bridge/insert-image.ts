import { v4 as createId } from "uuid";
import type { AssetSummary } from "@/domain/assets";
import { buildUploadedImage } from "../core/interaction/external";
import type { EditorCore } from "../core/session";
import type { ImageRef, Point } from "../core/types";
import { getCanvasViewCenter } from "./canvas-view";

const ORIGIN: Point = { x: 0, y: 0 };

export function insertImageAt(
  core: EditorCore,
  image: ImageRef,
  at: Point,
): boolean {
  const pageId = core.getSnapshot().doc.currentPageId;
  if (pageId === null) return false;
  const id = createId();
  const { width, height } = buildUploadedImage(id, image, ORIGIN).props;
  const node = buildUploadedImage(id, image, {
    x: at.x - width / 2,
    y: at.y - height / 2,
  });
  const result = core.transaction([
    { kind: "createNode", pageId, parentId: null, index: null, node },
  ]);
  if (result.kind !== "ok") return false;
  core.select([node.id]);
  return true;
}

export function insertImageAtViewCenter(
  core: EditorCore,
  image: ImageRef,
): boolean {
  return insertImageAt(core, image, getCanvasViewCenter(core) ?? ORIGIN);
}

export function applyImageFill(core: EditorCore, image: ImageRef): boolean {
  const { doc, selectedIds } = core.getSnapshot();
  if (doc.currentPageId === null || selectedIds.length === 0) return false;
  return (
    core.dispatch({
      kind: "setProps",
      pageId: doc.currentPageId,
      nodeIds: selectedIds,
      props: { image },
    }).kind === "ok"
  );
}

export function toAssetImageRef(
  asset: Pick<AssetSummary, "url" | "width" | "height" | "name">,
): ImageRef {
  return {
    src: asset.url,
    width: asset.width,
    height: asset.height,
    name: asset.name,
  };
}
