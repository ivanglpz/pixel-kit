import {
  getCurrentPage,
  type DocumentState,
  type PageState,
} from "../core/document";
import { buildScene, diffScene, isEmptyDiff, type Scene } from "../core/scene";
import type { EditorCore } from "../core/session";
import type { Renderer } from "./protocol";

interface ConnectionCell {
  doc: DocumentState | null;
  scene: Scene | null;
  isFlushScheduled: boolean;
  frameHandle: number;
}

export function connectCore(
  core: EditorCore,
  renderer: Renderer,
  onPageChange: (page: PageState) => void,
): () => void {
  // Único punto mutable de la conexión: lo último enviado y el frame pendiente.
  const cell: ConnectionCell = {
    doc: null,
    scene: null,
    isFlushScheduled: false,
    frameHandle: 0,
  };

  const flush = () => {
    cell.isFlushScheduled = false;
    const { doc } = core.getSnapshot();
    if (doc === cell.doc) return;
    cell.doc = doc;
    const page = getCurrentPage(doc);
    if (page === null) return;

    const scene = buildScene(page);
    const diff = diffScene(cell.scene, scene);
    const isNewPage = cell.scene === null || cell.scene.pageId !== scene.pageId;
    cell.scene = scene;
    if (isNewPage) onPageChange(page);
    if (!isEmptyDiff(diff)) renderer.applyDiff(diff);
  };

  const schedule = () => {
    if (cell.isFlushScheduled) return;
    cell.isFlushScheduled = true;
    cell.frameHandle = requestAnimationFrame(flush);
  };

  const unsubscribe = core.subscribe("doc", schedule);
  schedule();

  return () => {
    unsubscribe();
    cancelAnimationFrame(cell.frameHandle);
  };
}
