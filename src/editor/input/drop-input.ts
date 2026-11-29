import { ASSET_DRAG_MIME, parseAssetDragPayload } from "../core/asset-drag";
import { getCurrentPage } from "../core/document";
import type { EditorCore } from "../core/session";
import type { ImageRef, Point } from "../core/types";
import { screenToWorld } from "../core/viewport";
import { toContainerPoint } from "./pointer";

const FILES_TYPE = "Files";

interface DropOptions {
  readonly uploadFiles: (files: readonly File[], at: Point) => void;
  readonly insertImage: (image: ImageRef, at: Point) => void;
}

function isAcceptedDrag(dataTransfer: DataTransfer | null): boolean {
  if (dataTransfer === null) return false;
  const types = [...dataTransfer.types];
  return types.includes(FILES_TYPE) || types.includes(ASSET_DRAG_MIME);
}

export function attachDropInput(
  container: HTMLElement,
  core: EditorCore,
  options: DropOptions,
): () => void {
  const toWorldPoint = (event: DragEvent): Point | null => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return null;
    return screenToWorld(page.viewport, toContainerPoint(event, container));
  };

  const handleDragOver = (event: DragEvent) => {
    if (!isAcceptedDrag(event.dataTransfer)) return;
    event.preventDefault();
    if (event.dataTransfer !== null) event.dataTransfer.dropEffect = "copy";
  };

  const handleDrop = (event: DragEvent) => {
    const { dataTransfer } = event;
    if (dataTransfer === null || !isAcceptedDrag(dataTransfer)) return;
    event.preventDefault();
    const at = toWorldPoint(event);
    if (at === null) return;
    const payload = dataTransfer.getData(ASSET_DRAG_MIME);
    if (payload !== "") {
      const image = parseAssetDragPayload(payload);
      if (image !== null) options.insertImage(image, at);
      return;
    }
    const files = [...dataTransfer.files];
    if (files.length > 0) options.uploadFiles(files, at);
  };

  container.addEventListener("dragover", handleDragOver);
  container.addEventListener("drop", handleDrop);

  return () => {
    container.removeEventListener("dragover", handleDragOver);
    container.removeEventListener("drop", handleDrop);
  };
}
