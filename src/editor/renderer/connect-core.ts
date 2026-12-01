import { buildComponentIndex } from "../core/components/index-components";
import { getCurrentPage, type DocumentState } from "../core/document";
import { buildOverlay } from "../core/interaction/overlay";
import { buildScene, diffScene, isEmptyDiff, type Scene } from "../core/scene";
import type { EditorCore } from "../core/session";
import type { Renderer } from "./protocol";

interface ConnectionCell {
  doc: DocumentState | null;
  scene: Scene | null;
  isFlushScheduled: boolean;
  frameHandle: number;
  isOverlayScheduled: boolean;
  overlayHandle: number;
}

export function connectCore(
  core: EditorCore,
  renderer: Renderer,
  isReadOnly: boolean,
): () => void {
  const cell: ConnectionCell = {
    doc: null,
    scene: null,
    isFlushScheduled: false,
    frameHandle: 0,
    isOverlayScheduled: false,
    overlayHandle: 0,
  };

  const flush = () => {
    cell.isFlushScheduled = false;
    const { doc, caches } = core.getSnapshot();
    if (doc === cell.doc) return;
    cell.doc = doc;
    const page = getCurrentPage(doc);
    if (page === null) return;

    const scene = buildScene(
      page,
      cell.scene,
      buildComponentIndex(doc, caches),
    );
    const diff = diffScene(cell.scene, scene);
    const isNewPage = cell.scene === null || cell.scene.pageId !== scene.pageId;
    cell.scene = scene;
    if (isNewPage) renderer.setViewport(page.viewport);
    if (!isEmptyDiff(diff)) renderer.applyDiff(diff);
  };

  const schedule = () => {
    if (cell.isFlushScheduled) return;
    cell.isFlushScheduled = true;
    cell.frameHandle = requestAnimationFrame(flush);
  };

  const flushOverlay = () => {
    cell.isOverlayScheduled = false;
    renderer.setOverlay(
      buildOverlay(core.getSnapshot(), { scene: cell.scene, isReadOnly }),
    );
  };

  const scheduleOverlay = () => {
    if (cell.isOverlayScheduled) return;
    cell.isOverlayScheduled = true;
    cell.overlayHandle = requestAnimationFrame(flushOverlay);
  };

  const syncViewport = () => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page !== null) renderer.setViewport(page.viewport);
  };

  const unsubscribeDoc = core.subscribe("doc", schedule);
  const unsubscribeViewport = core.subscribe("viewport", syncViewport);
  const unsubscribeSelection = core.subscribe("selection", scheduleOverlay);
  const unsubscribeInteraction = core.subscribe("interaction", scheduleOverlay);
  const unsubscribeOverlayDoc = core.subscribe("doc", scheduleOverlay);
  schedule();
  scheduleOverlay();

  return () => {
    unsubscribeDoc();
    unsubscribeViewport();
    unsubscribeSelection();
    unsubscribeInteraction();
    unsubscribeOverlayDoc();
    cancelAnimationFrame(cell.frameHandle);
    cancelAnimationFrame(cell.overlayHandle);
  };
}
