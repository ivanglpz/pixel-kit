import type { SceneDiff } from "../core/scene";
import type { Viewport } from "../core/types";
import { rasterizeIcon } from "./icon-bitmap";
import type {
  FromWorkerMessage,
  RasterizeRequest,
  Renderer,
  RendererSize,
  ToWorkerMessage,
} from "./protocol";

export interface RendererClient extends Renderer {
  readonly getViewport: () => Viewport;
  readonly resize: (size: RendererSize) => void;
  readonly dispose: () => void;
}

interface PendingExport {
  readonly resolve: (blob: Blob) => void;
  readonly reject: (error: Error) => void;
}

interface ClientCell {
  viewport: Viewport;
  isViewportScheduled: boolean;
  frameHandle: number;
  requestedIcons: readonly string[];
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
): RendererClient {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });

  // Único punto mutable del cliente: el viewport pendiente y los pedidos en vuelo.
  const cell: ClientCell = {
    viewport: INITIAL_VIEWPORT,
    isViewportScheduled: false,
    frameHandle: 0,
    requestedIcons: [],
    nextRequestId: 1,
    pendingExports: {},
  };

  const post = (message: ToWorkerMessage, transfer: Transferable[] = []) =>
    worker.postMessage(message, transfer);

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

  const handleError = (event: ErrorEvent) => {
    console.error("Renderer worker failed", event.message);
  };

  worker.addEventListener("message", handleMessage);
  worker.addEventListener("error", handleError);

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
    rasterizeIcon(source, width, height).then((bitmap) =>
      post(
        { kind: "icon-bitmap", source, bitmap },
        bitmap === null ? [] : [bitmap],
      ),
    );
  };

  const applyDiff = (diff: SceneDiff) => {
    diff.upserts.forEach((node) => {
      if (node.kind === "ICON") {
        requestIcon(node.source, node.sourceWidth, node.sourceHeight);
      }
    });
    post({ kind: "diff", diff });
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
      const requestId = cell.nextRequestId;
      cell.nextRequestId = requestId + 1;
      cell.pendingExports = {
        ...cell.pendingExports,
        [requestId]: { resolve, reject },
      };
      post({ kind: "export", requestId, request });
    });

  const dispose = () => {
    cancelAnimationFrame(cell.frameHandle);
    Object.values(cell.pendingExports).forEach((pending) =>
      pending.reject(new Error("The renderer was disposed")),
    );
    cell.pendingExports = {};
    post({ kind: "dispose" });
    worker.terminate();
  };

  return {
    applyDiff,
    setViewport,
    rasterize,
    getViewport: () => cell.viewport,
    resize: (next) => post({ kind: "resize", size: next }),
    dispose,
  };
}
