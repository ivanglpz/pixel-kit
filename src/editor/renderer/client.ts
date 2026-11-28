import type { SceneDiff } from "../core/scene";
import type { Viewport } from "../core/types";
import { rasterizeIconWithRetry } from "./icon-bitmap";
import type {
  FromWorkerMessage,
  RasterizeRequest,
  Renderer,
  RendererSize,
  ToWorkerMessage,
} from "./protocol";

export interface RendererClient extends Renderer {
  readonly resize: (size: RendererSize) => void;
  readonly dispose: () => void;
}

interface PendingExport {
  readonly resolve: (blob: Blob) => void;
  readonly reject: (error: Error) => void;
}

interface ClientCell {
  isDisposed: boolean;
  viewport: Viewport;
  isViewportScheduled: boolean;
  frameHandle: number;
  requestedIcons: readonly string[];
  iconsByNode: Readonly<Record<string, string>>;
  nextRequestId: number;
  pendingExports: Readonly<Record<number, PendingExport>>;
}

const INITIAL_VIEWPORT: Viewport = {
  scale: { x: 1, y: 1 },
  position: { x: 0, y: 0 },
};

export function createRendererClient(
  content: HTMLCanvasElement,
  overlay: HTMLCanvasElement,
  size: RendererSize,
  onCrash: () => void,
): RendererClient {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });

  // Único punto mutable del cliente: el viewport pendiente y los pedidos en vuelo.
  const cell: ClientCell = {
    isDisposed: false,
    viewport: INITIAL_VIEWPORT,
    isViewportScheduled: false,
    frameHandle: 0,
    requestedIcons: [],
    iconsByNode: {},
    nextRequestId: 1,
    pendingExports: {},
  };

  const post = (message: ToWorkerMessage, transfer: Transferable[] = []) => {
    if (cell.isDisposed) return;
    worker.postMessage(message, transfer);
  };

  const handleMessage = (event: MessageEvent<FromWorkerMessage>) => {
    const message = event.data;
    if (message.kind !== "export-done") return;
    const pending = cell.pendingExports[message.requestId] ?? null;
    if (pending === null) return;
    cell.pendingExports = Object.fromEntries(
      Object.entries(cell.pendingExports).filter(
        ([id]) => Number(id) !== message.requestId,
      ),
    );
    if (message.blob === null) {
      pending.reject(new Error("The renderer could not export the selection"));
      return;
    }
    pending.resolve(message.blob);
  };

  const rejectPendingExports = (reason: string) => {
    Object.values(cell.pendingExports).forEach((pending) =>
      pending.reject(new Error(reason)),
    );
    cell.pendingExports = {};
  };

  const handleCrash = () => {
    if (cell.isDisposed) return;
    cell.isDisposed = true;
    cancelAnimationFrame(cell.frameHandle);
    rejectPendingExports("The renderer stopped unexpectedly");
    worker.terminate();
    onCrash();
  };

  worker.addEventListener("message", handleMessage);
  worker.addEventListener("error", handleCrash);
  worker.addEventListener("messageerror", handleCrash);

  const offscreenContent = content.transferControlToOffscreen();
  const offscreenOverlay = overlay.transferControlToOffscreen();
  post(
    {
      kind: "init",
      content: offscreenContent,
      overlay: offscreenOverlay,
      size,
    },
    [offscreenContent, offscreenOverlay],
  );

  const requestIcon = (source: string, width: number, height: number) => {
    if (cell.requestedIcons.includes(source)) return;
    cell.requestedIcons = [...cell.requestedIcons, source];
    rasterizeIconWithRetry(source, width, height).then((bitmap) => {
      if (cell.isDisposed || !cell.requestedIcons.includes(source)) {
        bitmap?.close();
        return;
      }
      post(
        { kind: "icon-bitmap", source, bitmap },
        bitmap === null ? [] : [bitmap],
      );
    });
  };

  const releaseUnusedIcons = (diff: SceneDiff) => {
    const kept =
      diff.kind === "reset"
        ? {}
        : Object.fromEntries(
            Object.entries(cell.iconsByNode).filter(
              ([nodeId]) => !diff.removes.includes(nodeId),
            ),
          );
    cell.iconsByNode = {
      ...kept,
      ...Object.fromEntries(
        diff.upserts.flatMap((node) =>
          node.kind === "ICON" ? [[node.id, node.source]] : [],
        ),
      ),
    };
    const live = Object.values(cell.iconsByNode);
    const released = cell.requestedIcons.filter(
      (source) => !live.includes(source),
    );
    if (released.length === 0) return;
    cell.requestedIcons = cell.requestedIcons.filter((source) =>
      live.includes(source),
    );
    post({ kind: "icon-release", sources: released });
  };

  const applyDiff = (diff: SceneDiff) => {
    diff.upserts.forEach((node) => {
      if (node.kind === "ICON") {
        requestIcon(node.source, node.sourceWidth, node.sourceHeight);
      }
    });
    post({ kind: "diff", diff });
    releaseUnusedIcons(diff);
  };

  const flushViewport = () => {
    cell.isViewportScheduled = false;
    post({ kind: "viewport", viewport: cell.viewport });
  };

  const setViewport = (viewport: Viewport) => {
    cell.viewport = viewport;
    if (cell.isViewportScheduled) return;
    cell.isViewportScheduled = true;
    cell.frameHandle = requestAnimationFrame(flushViewport);
  };

  const rasterize = (request: RasterizeRequest) =>
    new Promise<Blob>((resolve, reject) => {
      if (cell.isDisposed) {
        reject(new Error("The renderer is not running"));
        return;
      }
      const requestId = cell.nextRequestId;
      cell.nextRequestId = requestId + 1;
      cell.pendingExports = {
        ...cell.pendingExports,
        [requestId]: { resolve, reject },
      };
      post({ kind: "export", requestId, request });
    });

  const dispose = () => {
    if (cell.isDisposed) return;
    post({ kind: "dispose" });
    cell.isDisposed = true;
    cancelAnimationFrame(cell.frameHandle);
    rejectPendingExports("The renderer was disposed");
    worker.terminate();
  };

  return {
    applyDiff,
    setViewport,
    rasterize,
    resize: (next) => post({ kind: "resize", size: next }),
    dispose,
  };
}
