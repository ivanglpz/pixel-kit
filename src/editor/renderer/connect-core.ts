import { buildComponentIndex } from "../core/components/index-components";
import { getCurrentPage, type DocumentState } from "../core/document";
import { buildOverlay } from "../core/interaction/overlay";
import { buildScene, diffScene, isEmptyDiff, type Scene } from "../core/scene";
import type { EditorCore } from "../core/session";
import { createCell, type Cell } from "./cell";
import type { Renderer } from "./protocol";

interface ConnectionCell {
  readonly doc: DocumentState | null;
  readonly scene: Scene | null;
  readonly isFlushScheduled: boolean;
  readonly frameHandle: number;
  readonly isOverlayScheduled: boolean;
  readonly overlayHandle: number;
}

type ConnectionRef = Cell<ConnectionCell>;

const INITIAL_CONNECTION: ConnectionCell = {
  doc: null,
  scene: null,
  isFlushScheduled: false,
  frameHandle: 0,
  isOverlayScheduled: false,
  overlayHandle: 0,
};

function flushDoc(ref: ConnectionRef, core: EditorCore, renderer: Renderer) {
  ref.update((current) => ({ ...current, isFlushScheduled: false }));
  const { doc, caches } = core.getSnapshot();
  const previous = ref.get().scene;
  if (doc === ref.get().doc) return;
  ref.update((current) => ({ ...current, doc }));
  const page = getCurrentPage(doc);
  if (page === null) return;

  const scene = buildScene(page, previous, buildComponentIndex(doc, caches));
  const diff = diffScene(previous, scene);
  const isNewPage = previous === null || previous.pageId !== scene.pageId;
  ref.update((current) => ({ ...current, scene }));
  if (isNewPage) renderer.setViewport(page.viewport);
  if (!isEmptyDiff(diff)) renderer.applyDiff(diff);
}

function flushOverlay(
  ref: ConnectionRef,
  core: EditorCore,
  renderer: Renderer,
  isReadOnly: boolean,
) {
  ref.update((current) => ({ ...current, isOverlayScheduled: false }));
  renderer.setOverlay(
    buildOverlay(core.getSnapshot(), { scene: ref.get().scene, isReadOnly }),
  );
}

function syncViewport(core: EditorCore, renderer: Renderer) {
  const page = getCurrentPage(core.getSnapshot().doc);
  if (page !== null) renderer.setViewport(page.viewport);
}

function scheduleFlush(
  ref: ConnectionRef,
  core: EditorCore,
  renderer: Renderer,
) {
  if (ref.get().isFlushScheduled) return;
  ref.update((current) => ({ ...current, isFlushScheduled: true }));
  const frameHandle = requestAnimationFrame(() =>
    flushDoc(ref, core, renderer),
  );
  ref.update((current) => ({ ...current, frameHandle }));
}

function scheduleOverlayFlush(
  ref: ConnectionRef,
  core: EditorCore,
  renderer: Renderer,
  isReadOnly: boolean,
) {
  if (ref.get().isOverlayScheduled) return;
  ref.update((current) => ({ ...current, isOverlayScheduled: true }));
  const overlayHandle = requestAnimationFrame(() =>
    flushOverlay(ref, core, renderer, isReadOnly),
  );
  ref.update((current) => ({ ...current, overlayHandle }));
}

export function connectCore(
  core: EditorCore,
  renderer: Renderer,
  isReadOnly: boolean,
): () => void {
  const ref = createCell(INITIAL_CONNECTION);
  const schedule = () => scheduleFlush(ref, core, renderer);
  const scheduleOverlay = () =>
    scheduleOverlayFlush(ref, core, renderer, isReadOnly);

  const unsubscribes = [
    core.subscribe("doc", schedule),
    core.subscribe("viewport", () => syncViewport(core, renderer)),
    core.subscribe("selection", scheduleOverlay),
    core.subscribe("interaction", scheduleOverlay),
    core.subscribe("marks", scheduleOverlay),
    core.subscribe("doc", scheduleOverlay),
  ];
  schedule();
  scheduleOverlay();

  return () => {
    unsubscribes.forEach((unsubscribe) => unsubscribe());
    cancelAnimationFrame(ref.get().frameHandle);
    cancelAnimationFrame(ref.get().overlayHandle);
  };
}
