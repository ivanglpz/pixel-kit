import { createCanvasRenderer, type CanvasRenderer } from "./canvas-renderer";
import { createCell, type Cell } from "./cell";
import type { FromWorkerMessage, ToWorkerMessage } from "./protocol";

export interface RendererHost {
  readonly handle: (message: ToWorkerMessage) => void;
}

interface HostCell {
  readonly renderer: CanvasRenderer | null;
}

type Post = (message: FromWorkerMessage) => void;

function exportBlob(
  renderer: CanvasRenderer,
  request: Extract<ToWorkerMessage, { kind: "export" }>,
  post: Post,
) {
  const done = (blob: Blob | null) =>
    post({ kind: "export-done", requestId: request.requestId, blob });
  renderer
    .rasterize(request.request)
    .then(done)
    .catch(() => done(null));
}

function applyToRenderer(
  ref: Cell<HostCell>,
  renderer: CanvasRenderer,
  message: Exclude<ToWorkerMessage, { kind: "init" }>,
  post: Post,
) {
  switch (message.kind) {
    case "resize":
      renderer.resize(message.size);
      return;
    case "diff":
      renderer.applyDiff(message.diff);
      return;
    case "viewport":
      renderer.setViewport(message.viewport);
      return;
    case "overlay":
      renderer.setOverlay(message.overlay);
      return;
    case "icon-bitmap":
      renderer.registerIcon(message.source, message.bitmap);
      return;
    case "icon-release":
      renderer.releaseIcons(message.sources);
      return;
    case "export":
      exportBlob(renderer, message, post);
      return;
    case "dispose":
      renderer.dispose();
      ref.update(() => ({ renderer: null }));
      return;
  }
}

export function createRendererHost(post: Post): RendererHost {
  const ref = createCell<HostCell>({ renderer: null });

  const reportFault = (error: unknown) =>
    post({
      kind: "fault",
      detail:
        error instanceof Error ? (error.stack ?? error.message) : String(error),
    });

  const run = (message: ToWorkerMessage) => {
    if (message.kind === "init") {
      const renderer = createCanvasRenderer(
        message.content,
        message.overlay,
        message.size,
        reportFault,
      );
      ref.update(() => ({ renderer }));
      post({ kind: "ready" });
      return;
    }
    const { renderer } = ref.get();
    if (renderer === null) return;
    applyToRenderer(ref, renderer, message, post);
  };

  const handle = (message: ToWorkerMessage) => {
    try {
      run(message);
    } catch (error) {
      reportFault(error);
    }
  };

  return { handle };
}
