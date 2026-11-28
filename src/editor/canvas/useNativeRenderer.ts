import { useContext, useEffect, type RefObject } from "react";
import { CoreContext } from "../bridge/CoreContext";
import { applyWheel } from "../core/viewport";
import { connectCore } from "../renderer/connect-core";
import { createRendererClient } from "../renderer/client";
import type { RendererSize } from "../renderer/protocol";

const CANVAS_CLASS = "absolute inset-0 block h-full w-full";

function createLayer(isInteractive: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.className = isInteractive
    ? CANVAS_CLASS
    : `${CANVAS_CLASS} pointer-events-none`;
  return canvas;
}

function readSize(width: number, height: number): RendererSize {
  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height)),
    dpr: window.devicePixelRatio || 1,
  };
}

export function useNativeRenderer(
  containerRef: RefObject<HTMLDivElement | null>,
) {
  const core = useContext(CoreContext);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || core === null) return;
    if (
      typeof HTMLCanvasElement.prototype.transferControlToOffscreen !==
      "function"
    ) {
      console.error("This browser can't render the editor canvas in a worker");
      return;
    }

    const content = createLayer(false);
    const overlay = createLayer(true);
    container.append(content, overlay);

    const client = createRendererClient(
      content,
      overlay,
      readSize(container.clientWidth, container.clientHeight),
    );

    const stopCore = connectCore(core, client, (page) =>
      client.setViewport(page.viewport),
    );

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      client.setViewport(
        applyWheel(client.getViewport(), {
          deltaX: event.deltaX,
          deltaY: event.deltaY,
          anchor: { x: event.offsetX, y: event.offsetY },
          isZoom: event.ctrlKey || event.metaKey,
        }),
      );
    };
    overlay.addEventListener("wheel", handleWheel, { passive: false });

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      client.resize(readSize(width, height));
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      overlay.removeEventListener("wheel", handleWheel);
      stopCore();
      client.dispose();
      content.remove();
      overlay.remove();
    };
  }, [containerRef, core]);
}
