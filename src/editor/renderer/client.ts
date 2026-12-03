import type { SceneDiff } from "../core/scene";
import type { Viewport } from "../core/types";
import { createCell, type Cell } from "./cell";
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
  readonly isDisposed: boolean;
  readonly isReady: boolean;
  readonly viewport: Viewport;
  readonly isViewportScheduled: boolean;
  readonly frameHandle: number;
  readonly requestedIcons: readonly string[];
  readonly iconsByNode: Readonly<Record<string, string>>;
  readonly nextRequestId: number;
  readonly pendingExports: Readonly<Record<string, PendingExport>>;
  readonly transport: RendererTransport | null;
}

type ClientRef = Cell<ClientCell>;
type CrashHandler = (reason: RendererCrashReason) => void;

const INITIAL_VIEWPORT: Viewport = {
  scale: { x: 1, y: 1 },
  position: { x: 0, y: 0 },
};

const INITIAL_CLIENT: ClientCell = {
  isDisposed: false,
  isReady: false,
  viewport: INITIAL_VIEWPORT,
  isViewportScheduled: false,
  frameHandle: 0,
  requestedIcons: [],
  iconsByNode: {},
  nextRequestId: 1,
  pendingExports: {},
  transport: null,
};

function postTo(
  ref: ClientRef,
  message: ToWorkerMessage,
  transfer: readonly Transferable[] = [],
) {
  const { isDisposed, transport } = ref.get();
  if (isDisposed || transport === null) return;
  transport.post(message, transfer);
}

function settleExport(
  ref: ClientRef,
  message: Extract<FromWorkerMessage, { kind: "export-done" }>,
) {
  const pending = ref.get().pendingExports[message.requestId] ?? null;
  if (pending === null) return;
  ref.update((current) => ({
    ...current,
    pendingExports: Object.fromEntries(
      Object.entries(current.pendingExports).filter(
        ([id]) => Number(id) !== message.requestId,
      ),
    ),
  }));
  if (message.blob === null) {
    pending.reject(new Error("The renderer could not export the selection"));
    return;
  }
  pending.resolve(message.blob);
}

function rejectPendingExports(ref: ClientRef, reason: string) {
  Object.values(ref.get().pendingExports).forEach((pending) =>
    pending.reject(new Error(reason)),
  );
  ref.update((current) => ({ ...current, pendingExports: {} }));
}

function stopClient(ref: ClientRef, reason: string) {
  ref.update((current) => ({ ...current, isDisposed: true }));
  cancelAnimationFrame(ref.get().frameHandle);
  rejectPendingExports(ref, reason);
  ref.get().transport?.close();
}

function crashClient(
  ref: ClientRef,
  onCrash: CrashHandler,
  reason: RendererCrashReason,
) {
  if (ref.get().isDisposed) return;
  stopClient(ref, "The renderer stopped unexpectedly");
  onCrash(reason);
}

function handleWorkerMessage(
  ref: ClientRef,
  onCrash: CrashHandler,
  message: FromWorkerMessage,
) {
  if (message.kind === "fault") {
    reportError("Renderer fault", message.detail);
    crashClient(ref, onCrash, "crash");
    return;
  }
  if (message.kind === "ready") {
    ref.update((current) => ({ ...current, isReady: true }));
    return;
  }
  if (message.kind === "export-done") settleExport(ref, message);
}

function createTransport(
  content: HTMLCanvasElement,
  isWorkerAllowed: boolean,
  onMessage: (message: FromWorkerMessage) => void,
  onWorkerError: () => void,
): RendererTransport {
  if (!isWorkerAllowed || !canRenderInWorker(content)) {
    return createInlineTransport(onMessage);
  }
  try {
    return createWorkerTransport(onMessage, onWorkerError);
  } catch (error) {
    reportError("Renderer worker could not be created", error);
    return createInlineTransport(onMessage);
  }
}

function requestIcon(
  ref: ClientRef,
  source: string,
  width: number,
  height: number,
) {
  if (ref.get().requestedIcons.includes(source)) return;
  ref.update((current) => ({
    ...current,
    requestedIcons: [...current.requestedIcons, source],
  }));
  void rasterizeIconWithRetry(source, width, height).then((bitmap) => {
    const { isDisposed, requestedIcons } = ref.get();
    if (isDisposed || !requestedIcons.includes(source)) {
      bitmap?.close();
      return;
    }
    postTo(
      ref,
      { kind: "icon-bitmap", source, bitmap },
      bitmap === null ? [] : [bitmap],
    );
  });
}

function iconsAfterDiff(
  current: Readonly<Record<string, string>>,
  diff: SceneDiff,
): Readonly<Record<string, string>> {
  const kept =
    diff.kind === "reset"
      ? {}
      : Object.fromEntries(
          Object.entries(current).filter(
            ([nodeId]) => !diff.removes.includes(nodeId),
          ),
        );
  return {
    ...kept,
    ...Object.fromEntries(
      diff.upserts.flatMap((node) =>
        node.kind === "ICON" ? [[node.id, node.source]] : [],
      ),
    ),
  };
}

function releaseUnusedIcons(ref: ClientRef, diff: SceneDiff) {
  ref.update((current) => ({
    ...current,
    iconsByNode: iconsAfterDiff(current.iconsByNode, diff),
  }));
  const live = Object.values(ref.get().iconsByNode);
  const released = ref
    .get()
    .requestedIcons.filter((source) => !live.includes(source));
  if (released.length === 0) return;
  ref.update((current) => ({
    ...current,
    requestedIcons: current.requestedIcons.filter((source) =>
      live.includes(source),
    ),
  }));
  postTo(ref, { kind: "icon-release", sources: released });
}

function applyClientDiff(ref: ClientRef, diff: SceneDiff) {
  diff.upserts.forEach((node) => {
    if (node.kind === "ICON") {
      requestIcon(ref, node.source, node.sourceWidth, node.sourceHeight);
    }
  });
  postTo(ref, { kind: "diff", diff });
  releaseUnusedIcons(ref, diff);
}

function flushViewport(ref: ClientRef) {
  ref.update((current) => ({ ...current, isViewportScheduled: false }));
  postTo(ref, { kind: "viewport", viewport: ref.get().viewport });
}

function setClientViewport(ref: ClientRef, viewport: Viewport) {
  ref.update((current) => ({ ...current, viewport }));
  if (ref.get().isViewportScheduled) return;
  ref.update((current) => ({ ...current, isViewportScheduled: true }));
  const frameHandle = requestAnimationFrame(() => flushViewport(ref));
  ref.update((current) => ({ ...current, frameHandle }));
}

function rasterizeClient(ref: ClientRef, request: RasterizeRequest) {
  return new Promise<Blob>((resolve, reject) => {
    if (ref.get().isDisposed) {
      reject(new Error("The renderer is not running"));
      return;
    }
    const requestId = ref.get().nextRequestId;
    ref.update((current) => ({
      ...current,
      nextRequestId: requestId + 1,
      pendingExports: {
        ...current.pendingExports,
        [requestId]: { resolve, reject },
      },
    }));
    postTo(ref, { kind: "export", requestId, request });
  });
}

function disposeClient(ref: ClientRef) {
  if (ref.get().isDisposed) return;
  postTo(ref, { kind: "dispose" });
  stopClient(ref, "The renderer was disposed");
}

export function createRendererClient(
  content: HTMLCanvasElement,
  overlay: HTMLCanvasElement,
  size: RendererSize,
  isWorkerAllowed: boolean,
  onCrash: CrashHandler,
): RendererClient {
  const ref = createCell(INITIAL_CLIENT);
  const transport = createTransport(
    content,
    isWorkerAllowed,
    (message) => handleWorkerMessage(ref, onCrash, message),
    () => {
      const reason = ref.get().isReady ? "crash" : "worker-unavailable";
      crashClient(ref, onCrash, reason);
    },
  );
  ref.update((current) => ({ ...current, transport }));
  transport.start(content, overlay, size);

  return {
    applyDiff: (diff) => applyClientDiff(ref, diff),
    setViewport: (viewport) => setClientViewport(ref, viewport),
    setOverlay: (next) => postTo(ref, { kind: "overlay", overlay: next }),
    rasterize: (request) => rasterizeClient(ref, request),
    resize: (next) => postTo(ref, { kind: "resize", size: next }),
    dispose: () => disposeClient(ref),
  };
}
