import { createCanvasRenderer, type CanvasRenderer } from "./canvas-renderer";
import type { FromWorkerMessage, ToWorkerMessage } from "./protocol";

interface WorkerCell {
  renderer: CanvasRenderer | null;
}

const cell: WorkerCell = { renderer: null };

function post(message: FromWorkerMessage) {
  self.postMessage(message);
}

function handleMessage(message: ToWorkerMessage) {
  if (message.kind === "init") {
    cell.renderer = createCanvasRenderer(
      message.content,
      message.overlay,
      message.size,
    );
    post({ kind: "ready" });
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
    case "icon-release":
      renderer.releaseIcons(message.sources);
      return;
    case "export":
      renderer
        .rasterize(message.request)
        .then((blob) =>
          post({
            kind: "export-done",
            requestId: message.requestId,
            blob,
          }),
        )
        .catch(() =>
          post({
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

self.addEventListener("message", (event: MessageEvent<ToWorkerMessage>) =>
  handleMessage(event.data),
);
