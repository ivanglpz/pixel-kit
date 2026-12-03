import {
  ASSET_DRAG_MIME,
  COMPONENT_DRAG_MIME,
  parseAssetDragPayload,
  parseComponentDragPayload,
} from "../core/asset-drag";
import { getCurrentPage } from "../core/document";
import type { EditorCore } from "../core/session";
import type { ImageRef, Point } from "../core/types";
import { screenToWorld } from "../core/viewport";
import { toContainerPoint } from "./pointer";

const FILES_TYPE = "Files";

interface DropOptions {
  readonly uploadFiles: (files: readonly File[], at: Point) => void;
  readonly insertImage: (image: ImageRef, at: Point) => void;
  readonly insertComponent: ((componentId: string, at: Point) => void) | null;
}

function isAcceptedDrag(
  dataTransfer: DataTransfer | null,
  acceptsComponents: boolean,
): boolean {
  if (dataTransfer === null) return false;
  const types = [...dataTransfer.types];
  return (
    types.includes(FILES_TYPE) ||
    types.includes(ASSET_DRAG_MIME) ||
    (acceptsComponents && types.includes(COMPONENT_DRAG_MIME))
  );
}

function acceptedTransfer(
  event: DragEvent,
  acceptsComponents: boolean,
): DataTransfer | null {
  const { dataTransfer } = event;
  return isAcceptedDrag(dataTransfer, acceptsComponents) ? dataTransfer : null;
}

function dispatchDrop(
  dataTransfer: DataTransfer,
  options: DropOptions,
  at: Point,
) {
  const { insertComponent } = options;
  const componentId =
    insertComponent === null
      ? null
      : parseComponentDragPayload(dataTransfer.getData(COMPONENT_DRAG_MIME));
  if (insertComponent !== null && componentId !== null) {
    insertComponent(componentId, at);
    return;
  }
  const payload = dataTransfer.getData(ASSET_DRAG_MIME);
  if (payload !== "") {
    const image = parseAssetDragPayload(payload);
    if (image !== null) options.insertImage(image, at);
    return;
  }
  const files = [...dataTransfer.files];
  if (files.length > 0) options.uploadFiles(files, at);
}

export function attachDropInput(
  container: HTMLElement,
  core: EditorCore,
  options: DropOptions,
): () => void {
  const acceptsComponents = options.insertComponent !== null;

  const toWorldPoint = (event: DragEvent): Point | null => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return null;
    return screenToWorld(page.viewport, toContainerPoint(event, container));
  };

  const handleDragOver = (event: DragEvent) => {
    const dataTransfer = acceptedTransfer(event, acceptsComponents);
    if (dataTransfer === null) return;
    event.preventDefault();
    Object.assign(dataTransfer, { dropEffect: "copy" });
  };

  const handleDrop = (event: DragEvent) => {
    const dataTransfer = acceptedTransfer(event, acceptsComponents);
    if (dataTransfer === null) return;
    event.preventDefault();
    const at = toWorldPoint(event);
    if (at !== null) dispatchDrop(dataTransfer, options, at);
  };

  container.addEventListener("dragover", handleDragOver);
  container.addEventListener("drop", handleDrop);

  return () => {
    container.removeEventListener("dragover", handleDragOver);
    container.removeEventListener("drop", handleDrop);
  };
}
