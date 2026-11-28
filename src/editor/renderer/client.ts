import type { OverlayScene } from "../core/interaction/overlay-scene";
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
import {
  canRenderInWorker,
  createInlineTransport,
  createWorkerTransport,
  type RendererTransport,
} from "./transport";

export type RendererCrashReason = "crash" | "worker-unavailable";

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
  isReady: boolean;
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
  isWorkerAllowed: boolean,
  onCrash: (reason: RendererCrashReason) => void,
): RendererClient {
  // Único punto mutable del cliente: el viewport pendiente y los pedidos en vuelo.
  const cell: ClientCell = {
    isDisposed: false,
    isReady: false,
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
    transport.post(message, transfer);
  };

  const handleMessage = (message: FromWorkerMessage) => {
    if (message.kind === "fault") {
      console.error("Renderer fault", message.detail);
      handleCrash("crash");
      return;
    }
    if (message.kind === "ready") {
      cell.isReady = true;
      return;
    }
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

  const handleCrash = (reason: RendererCrashReason) => {
    if (cell.isDisposed) return;
    cell.isDisposed = true;
    cancelAnimationFrame(cell.frameHandle);
    rejectPendingExports("The renderer stopped unexpectedly");
    transport.close();
    onCrash(reason);
  };

  const handleWorkerError = () =>
    handleCrash(cell.isReady ? "crash" : "worker-unavailable");

  const createTransport = (): RendererTransport => {
    if (!isWorkerAllowed || !canRenderInWorker(content)) {
      return createInlineTransport(handleMessage);
    }
    try {
      return createWorkerTransport(handleMessage, handleWorkerError);
    } catch (error) {
      console.error("Renderer worker could not be created", error);
      return createInlineTransport(handleMessage);
    }
  };

  const transport = createTransport();
  transport.start(content, overlay, size);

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

  const setOverlay = (overlay: OverlayScene) =>
    post({ kind: "overlay", overlay });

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
    transport.close();
  };

  return {
    applyDiff,
    setViewport,
    setOverlay,
    rasterize,
    resize: (next) => post({ kind: "resize", size: next }),
    dispose,
  };
}
