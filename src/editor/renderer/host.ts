import { createCanvasRenderer, type CanvasRenderer } from "./canvas-renderer";
import type { FromWorkerMessage, ToWorkerMessage } from "./protocol";

export interface RendererHost {
  readonly handle: (message: ToWorkerMessage) => void;
}

interface HostCell {
  renderer: CanvasRenderer | null;
}

export function createRendererHost(
  post: (message: FromWorkerMessage) => void,
): RendererHost {
  const cell: { current: HostCell } = { current: { renderer: null } };

  const reportFault = (error: unknown) =>
    post({
      kind: "fault",
      detail:
        error instanceof Error ? (error.stack ?? error.message) : String(error),
    });

  const run = (message: ToWorkerMessage) => {
    if (message.kind === "init") {
      cell.current = {
        ...cell.current,
        renderer: createCanvasRenderer(
          message.content,
          message.overlay,
          message.size,
          reportFault,
        ),
      };
      post({ kind: "ready" });
      return;
    }
    const renderer = cell.current.renderer;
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
        cell.current = { ...cell.current, renderer: null };
        return;
    }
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
