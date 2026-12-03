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

interface DropContext {
  readonly container: HTMLElement;
  readonly core: EditorCore;
  readonly options: DropOptions;
  readonly acceptsComponents: boolean;
}

function toWorldPoint(context: DropContext, event: DragEvent): Point | null {
  const page = getCurrentPage(context.core.getSnapshot().doc);
  if (page === null) return null;
  return screenToWorld(
    page.viewport,
    toContainerPoint(event, context.container),
  );
}

function applyDrop(
  options: DropOptions,
  dataTransfer: DataTransfer,
  at: Point,
): void {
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

function createDragOverHandler(context: DropContext) {
  return (event: DragEvent) => {
    if (!isAcceptedDrag(event.dataTransfer, context.acceptsComponents)) return;
    event.preventDefault();
    if (event.dataTransfer !== null)
      Object.assign(event.dataTransfer, { dropEffect: "copy" });
  };
}

function createDropHandler(context: DropContext) {
  return (event: DragEvent) => {
    const { dataTransfer } = event;
    if (
      dataTransfer === null ||
      !isAcceptedDrag(dataTransfer, context.acceptsComponents)
    ) {
      return;
    }
    event.preventDefault();
    const at = toWorldPoint(context, event);
    if (at === null) return;
    applyDrop(context.options, dataTransfer, at);
  };
}

export function attachDropInput(
  container: HTMLElement,
  core: EditorCore,
  options: DropOptions,
): () => void {
  const context: DropContext = {
    container,
    core,
    options,
    acceptsComponents: options.insertComponent !== null,
  };
  const handleDragOver = createDragOverHandler(context);
  const handleDrop = createDropHandler(context);

  container.addEventListener("dragover", handleDragOver);
  container.addEventListener("drop", handleDrop);

  return () => {
    container.removeEventListener("dragover", handleDragOver);
    container.removeEventListener("drop", handleDrop);
  };
}
