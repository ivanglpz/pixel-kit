import { createCanvasRenderer, type CanvasRenderer } from "./canvas-renderer";
import type { FromWorkerMessage, ToWorkerMessage } from "./protocol";

interface WorkerScope {
  postMessage: (message: FromWorkerMessage) => void;
  onmessage: ((event: MessageEvent<ToWorkerMessage>) => void) | null;
}

interface WorkerCell {
  renderer: CanvasRenderer | null;
}

const scope = self as unknown as WorkerScope;
const cell: WorkerCell = { renderer: null };

function handleMessage(message: ToWorkerMessage) {
  if (message.kind === "init") {
    cell.renderer = createCanvasRenderer(
      message.content,
      message.overlay,
      message.size,
    );
    scope.postMessage({ kind: "ready" });
    return;
  }
  const renderer = cell.renderer;
  if (renderer === null) return;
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
    case "icon-bitmap":
      renderer.registerIcon(message.source, message.bitmap);
      return;
    case "export":
      renderer
        .rasterize(message.request)
        .then((blob) =>
          scope.postMessage({
            kind: "export-done",
            requestId: message.requestId,
            blob,
          }),
        )
        .catch(() =>
          scope.postMessage({
            kind: "export-done",
            requestId: message.requestId,
            blob: null,
          }),
        );
      return;
    case "dispose":
      renderer.dispose();
      cell.renderer = null;
      return;
  }
}

scope.onmessage = (event) => handleMessage(event.data);
