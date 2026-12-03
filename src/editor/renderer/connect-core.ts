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
  const cell: { current: ConnectionCell } = {
    current: {
      doc: null,
      scene: null,
      isFlushScheduled: false,
      frameHandle: 0,
      isOverlayScheduled: false,
      overlayHandle: 0,
    },
  };

  const flush = () => {
    cell.current = { ...cell.current, isFlushScheduled: false };
    const { doc, caches } = core.getSnapshot();
    if (doc === cell.current.doc) return;
    cell.current = { ...cell.current, doc: doc };
    const page = getCurrentPage(doc);
    if (page === null) return;

    const scene = buildScene(
      page,
      cell.current.scene,
      buildComponentIndex(doc, caches),
    );
    const diff = diffScene(cell.current.scene, scene);
    const isNewPage =
      cell.current.scene === null || cell.current.scene.pageId !== scene.pageId;
    cell.current = { ...cell.current, scene: scene };
    if (isNewPage) renderer.setViewport(page.viewport);
    if (!isEmptyDiff(diff)) renderer.applyDiff(diff);
  };

  const schedule = () => {
    if (cell.current.isFlushScheduled) return;
    cell.current = { ...cell.current, isFlushScheduled: true };
    cell.current = {
      ...cell.current,
      frameHandle: requestAnimationFrame(flush),
    };
  };

  const flushOverlay = () => {
    cell.current = { ...cell.current, isOverlayScheduled: false };
    renderer.setOverlay(
      buildOverlay(core.getSnapshot(), {
        scene: cell.current.scene,
        isReadOnly,
      }),
    );
  };

  const scheduleOverlay = () => {
    if (cell.current.isOverlayScheduled) return;
    cell.current = { ...cell.current, isOverlayScheduled: true };
    cell.current = {
      ...cell.current,
      overlayHandle: requestAnimationFrame(flushOverlay),
    };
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
    cancelAnimationFrame(cell.current.frameHandle);
    cancelAnimationFrame(cell.current.overlayHandle);
  };
}
