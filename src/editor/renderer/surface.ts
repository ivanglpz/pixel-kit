export type Surface = OffscreenCanvas | HTMLCanvasElement;

export type SurfaceContext =
  | OffscreenCanvasRenderingContext2D
  | CanvasRenderingContext2D;

export function createSurface(width: number, height: number): Surface {
  if (typeof OffscreenCanvas === "function") {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

const isHtmlCanvas = (surface: Surface): surface is HTMLCanvasElement =>
  typeof HTMLCanvasElement !== "undefined" &&
  surface instanceof HTMLCanvasElement;

export function surfaceToBlob(surface: Surface): Promise<Blob> {
  if (isHtmlCanvas(surface)) {
    return new Promise((resolve, reject) =>
      surface.toBlob(
        (blob) =>
          blob === null
            ? reject(new Error("The export canvas could not be encoded"))
            : resolve(blob),
        "image/png",
      ),
    );
  }
  return surface.convertToBlob({ type: "image/png" });
}

export function contextOf(surface: Surface): SurfaceContext | null {
  if (isHtmlCanvas(surface)) return surface.getContext("2d");
  return surface.getContext("2d");
}

export function releaseSurface(surface: Surface) {
  surface.width = 0;
  surface.height = 0;
}

export function resetAlpha(context: SurfaceContext) {
  context.globalAlpha = 1;
}

export function fillSurface(
  context: SurfaceContext,
  color: string,
  width: number,
  height: number,
) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = 1;
  context.fillStyle = color;
  context.fillRect(0, 0, width, height);
}
