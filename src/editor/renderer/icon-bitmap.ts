const ICON_RASTER_SIDE = 512;

export function iconRasterSize(width: number, height: number) {
  const longSide = Math.max(width, height, 1);
  const factor = ICON_RASTER_SIDE / longSide;
  return {
    width: Math.max(1, Math.round(width * factor)),
    height: Math.max(1, Math.round(height * factor)),
  };
}

export async function rasterizeIcon(
  source: string,
  sourceWidth: number,
  sourceHeight: number,
): Promise<ImageBitmap | null> {
  try {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = source;
    await image.decode();
    const size = iconRasterSize(sourceWidth, sourceHeight);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (context === null) return null;
    context.drawImage(image, 0, 0, size.width, size.height);
    const bitmap = await createImageBitmap(canvas);
    canvas.width = 0;
    canvas.height = 0;
    return bitmap;
  } catch {
    return null;
  }
}

const ICON_RETRY_DELAY_MS = 1_000;

export async function rasterizeIconWithRetry(
  source: string,
  sourceWidth: number,
  sourceHeight: number,
): Promise<ImageBitmap | null> {
  const first = await rasterizeIcon(source, sourceWidth, sourceHeight);
  if (first !== null) return first;
  await new Promise((resolve) => setTimeout(resolve, ICON_RETRY_DELAY_MS));
  return rasterizeIcon(source, sourceWidth, sourceHeight);
}
