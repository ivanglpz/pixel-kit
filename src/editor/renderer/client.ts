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
import { reportError } from "@/utils/report-error";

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
  pendingExports: Readonly<Record<string, PendingExport>>;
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
  const cell: { current: ClientCell } = {
    current: {
      isDisposed: false,
      isReady: false,
      viewport: INITIAL_VIEWPORT,
      isViewportScheduled: false,
      frameHandle: 0,
      requestedIcons: [],
      iconsByNode: {},
      nextRequestId: 1,
      pendingExports: {},
    },
  };

  const post = (
    message: ToWorkerMessage,
    transfer: readonly Transferable[] = [],
  ) => {
    if (cell.current.isDisposed) return;
    transport.post(message, transfer);
  };

  const handleMessage = (message: FromWorkerMessage) => {
    if (message.kind === "fault") {
      reportError("Renderer fault", message.detail);
      handleCrash("crash");
      return;
    }
    if (message.kind === "ready") {
      cell.current = { ...cell.current, isReady: true };
      return;
    }
    if (message.kind !== "export-done") return;
    const pending = cell.current.pendingExports[message.requestId] ?? null;
    if (pending === null) return;
    cell.current = {
      ...cell.current,
      pendingExports: Object.fromEntries(
        Object.entries(cell.current.pendingExports).filter(
          ([id]) => Number(id) !== message.requestId,
        ),
      ),
    };
    if (message.blob === null) {
      pending.reject(new Error("The renderer could not export the selection"));
      return;
    }
    pending.resolve(message.blob);
  };

  const rejectPendingExports = (reason: string) => {
    Object.values(cell.current.pendingExports).forEach((pending) =>
      pending.reject(new Error(reason)),
    );
    cell.current = { ...cell.current, pendingExports: {} };
  };

  const handleCrash = (reason: RendererCrashReason) => {
    if (cell.current.isDisposed) return;
    cell.current = { ...cell.current, isDisposed: true };
    cancelAnimationFrame(cell.current.frameHandle);
    rejectPendingExports("The renderer stopped unexpectedly");
    transport.close();
    onCrash(reason);
  };

  const handleWorkerError = () =>
    handleCrash(cell.current.isReady ? "crash" : "worker-unavailable");

  const createTransport = (): RendererTransport => {
    if (!isWorkerAllowed || !canRenderInWorker(content)) {
      return createInlineTransport(handleMessage);
    }
    try {
      return createWorkerTransport(handleMessage, handleWorkerError);
    } catch (error) {
      reportError("Renderer worker could not be created", error);
      return createInlineTransport(handleMessage);
    }
  };

  const transport = createTransport();
  transport.start(content, overlay, size);

  const requestIcon = (source: string, width: number, height: number) => {
    if (cell.current.requestedIcons.includes(source)) return;
    cell.current = {
      ...cell.current,
      requestedIcons: [...cell.current.requestedIcons, source],
    };
    void rasterizeIconWithRetry(source, width, height).then((bitmap) => {
      if (
        cell.current.isDisposed ||
        !cell.current.requestedIcons.includes(source)
      ) {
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
            Object.entries(cell.current.iconsByNode).filter(
              ([nodeId]) => !diff.removes.includes(nodeId),
            ),
          );
    cell.current = {
      ...cell.current,
      iconsByNode: {
        ...kept,
        ...Object.fromEntries(
          diff.upserts.flatMap((node) =>
            node.kind === "ICON" ? [[node.id, node.source]] : [],
          ),
        ),
      },
    };
    const live = Object.values(cell.current.iconsByNode);
    const released = cell.current.requestedIcons.filter(
      (source) => !live.includes(source),
    );
    if (released.length === 0) return;
    cell.current = {
      ...cell.current,
      requestedIcons: cell.current.requestedIcons.filter((source) =>
        live.includes(source),
      ),
    };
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
    cell.current = { ...cell.current, isViewportScheduled: false };
    post({ kind: "viewport", viewport: cell.current.viewport });
  };

  const setViewport = (viewport: Viewport) => {
    cell.current = { ...cell.current, viewport: viewport };
    if (cell.current.isViewportScheduled) return;
    cell.current = { ...cell.current, isViewportScheduled: true };
    cell.current = {
      ...cell.current,
      frameHandle: requestAnimationFrame(flushViewport),
    };
  };

  const setOverlay = (overlay: OverlayScene) =>
    post({ kind: "overlay", overlay });

  const rasterize = (request: RasterizeRequest) =>
    new Promise<Blob>((resolve, reject) => {
      if (cell.current.isDisposed) {
        reject(new Error("The renderer is not running"));
        return;
      }
      const requestId = cell.current.nextRequestId;
      cell.current = { ...cell.current, nextRequestId: requestId + 1 };
      cell.current = {
        ...cell.current,
        pendingExports: {
          ...cell.current.pendingExports,
          [requestId]: { resolve, reject },
        },
      };
      post({ kind: "export", requestId, request });
    });

  const dispose = () => {
    if (cell.current.isDisposed) return;
    post({ kind: "dispose" });
    cell.current = { ...cell.current, isDisposed: true };
    cancelAnimationFrame(cell.current.frameHandle);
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
