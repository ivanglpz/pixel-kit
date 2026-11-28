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

export function surfaceToBlob(surface: Surface): Promise<Blob> {
  if (surface instanceof HTMLCanvasElement) {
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
  if (surface instanceof HTMLCanvasElement) return surface.getContext("2d");
  return surface.getContext("2d");
}
