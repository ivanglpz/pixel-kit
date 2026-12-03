import { createRendererHost } from "./host";
import type {
  FromWorkerMessage,
  RendererSize,
  ToWorkerMessage,
} from "./protocol";
import { reportError } from "@/utils/report-error";

export interface RendererTransport {
  readonly start: (
    content: HTMLCanvasElement,
    overlay: HTMLCanvasElement,
    size: RendererSize,
  ) => void;
  readonly post: (
    message: ToWorkerMessage,
    transfer?: readonly Transferable[],
  ) => void;
  readonly close: () => void;
}

export function canRenderInWorker(canvas: HTMLCanvasElement): boolean {
  return typeof canvas.transferControlToOffscreen === "function";
}

function spawnWorker(
  onMessage: (message: FromWorkerMessage) => void,
  onCrash: () => void,
): Worker {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });
  worker.addEventListener("message", (event: MessageEvent<FromWorkerMessage>) =>
    onMessage(event.data),
  );
  worker.addEventListener("error", (event: ErrorEvent) => {
    reportError(
      "Renderer worker error",
      event.message,
      event.filename,
      event.lineno,
    );
    onCrash();
  });
  worker.addEventListener("messageerror", (event: MessageEvent) => {
    reportError("Renderer worker message error", event.data);
    onCrash();
  });
  return worker;
}

export function createWorkerTransport(
  onMessage: (message: FromWorkerMessage) => void,
  onCrash: () => void,
): RendererTransport {
  const worker = spawnWorker(onMessage, onCrash);

  const post = (
    message: ToWorkerMessage,
    transfer: readonly Transferable[] = [],
  ) => worker.postMessage(message, [...transfer]);

  const start = (
    content: HTMLCanvasElement,
    overlay: HTMLCanvasElement,
    size: RendererSize,
  ) => {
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
  };

  return { start, post, close: () => worker.terminate() };
}

export function createInlineTransport(
  onMessage: (message: FromWorkerMessage) => void,
): RendererTransport {
  const host = createRendererHost(onMessage);

  const post = (message: ToWorkerMessage) => host.handle(message);

  const start = (
    content: HTMLCanvasElement,
    overlay: HTMLCanvasElement,
    size: RendererSize,
  ) => post({ kind: "init", content, overlay, size });

  return { start, post, close: () => host.handle({ kind: "dispose" }) };
}
