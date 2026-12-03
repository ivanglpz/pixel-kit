import {
  IMAGE_QUALITY,
  canHaveAlpha,
  countGifFrames,
  encodeTypesFor,
  fitWithin,
  hasTransparentPixel,
  isLossyType,
  nextAttempt,
  renameForType,
  scaleSize,
  shouldKeepOriginal,
  type EncodeAttempt,
  type EncodeType,
  type ImageSize,
} from "@/utils/image-optimize";

type OptimizeImageParams = {
  readonly file: File;
  readonly maxSide: number;
  readonly maxBytes: number | null;
  readonly acceptedTypes: readonly string[];
};

const DECODE_OPTIONS: ImageBitmapOptions = { imageOrientation: "from-image" };

type Encoded =
  | { readonly kind: "done"; readonly blob: Blob; readonly size: ImageSize }
  | { readonly kind: "unsupported" };

interface Surface {
  readonly canvas: HTMLCanvasElement;
  readonly context: CanvasRenderingContext2D;
  readonly bitmap: ImageBitmap;
}

function render(surface: Surface, size: ImageSize, isOpaque: boolean) {
  const { canvas, context, bitmap } = surface;
  canvas.width = size.width;
  canvas.height = size.height;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  if (isOpaque) {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size.width, size.height);
  } else {
    context.clearRect(0, 0, size.width, size.height);
  }
  context.drawImage(bitmap, 0, 0, size.width, size.height);
}

function toBlob(canvas: HTMLCanvasElement, type: EncodeType, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Blob creation failed")),
      type,
      quality,
    );
  });
}

async function encode(
  surface: Surface,
  base: ImageSize,
  type: EncodeType,
  quality: number,
  maxBytes: number | null,
): Promise<Encoded> {
  const isLossy = isLossyType(type);
  const tryAttempt = async (attempt: EncodeAttempt): Promise<Encoded> => {
    const size = scaleSize(base, attempt.scale);
    render(surface, size, type === "image/jpeg");
    const blob = await toBlob(surface.canvas, type, attempt.quality);
    if (blob.type !== type) return { kind: "unsupported" };
    if (maxBytes === null || blob.size <= maxBytes) {
      return { kind: "done", blob, size };
    }
    const next = nextAttempt(attempt, isLossy, base);
    if (next === null) throw new Error("Image could not fit the size limit");
    return tryAttempt(next);
  };
  return tryAttempt({ scale: 1, quality });
}

async function isAnimatedGif(file: File): Promise<boolean> {
  if (file.type !== "image/gif") return false;
  return countGifFrames(new Uint8Array(await file.arrayBuffer())) > 1;
}

function readsTransparent(surface: Surface, base: ImageSize): boolean {
  render(surface, base, false);
  const pixels = surface.context.getImageData(0, 0, base.width, base.height);
  return hasTransparentPixel(pixels.data);
}

async function encodeFirstSupported(
  surface: Surface,
  base: ImageSize,
  maxBytes: number | null,
  types: readonly EncodeType[],
): Promise<{ type: EncodeType; blob: Blob; size: ImageSize }> {
  const [type, ...rest] = types;
  if (type === undefined) throw new Error("No supported image encoder");
  const encoded = await encode(surface, base, type, IMAGE_QUALITY, maxBytes);
  if (encoded.kind === "unsupported") {
    return encodeFirstSupported(surface, base, maxBytes, rest);
  }
  return { type, blob: encoded.blob, size: encoded.size };
}

function createSurface(bitmap: ImageBitmap): Surface {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas context unavailable");
  return { canvas, context, bitmap };
}

async function optimizeBitmap(
  params: OptimizeImageParams,
  bitmap: ImageBitmap,
): Promise<File> {
  const { file, maxSide, maxBytes, acceptedTypes } = params;
  const surface = createSurface(bitmap);

  const original = { width: bitmap.width, height: bitmap.height };
  const base = fitWithin(original, maxSide);
  const hasAlpha = canHaveAlpha(file.type) && readsTransparent(surface, base);

  const result = await encodeFirstSupported(
    surface,
    base,
    maxBytes,
    encodeTypesFor(hasAlpha),
  );
  const keepOriginal = shouldKeepOriginal({
    original: { size: file.size, type: file.type, ...original },
    optimized: { size: result.blob.size, type: result.type, ...result.size },
    acceptedTypes,
    maxSide,
    maxBytes,
  });
  if (keepOriginal) return file;

  return new File([result.blob], renameForType(file.name, result.type), {
    type: result.type,
  });
}

export async function optimizeImageFile(
  params: OptimizeImageParams,
): Promise<File> {
  const { file, maxBytes } = params;

  if (await isAnimatedGif(file)) {
    if (maxBytes === null || file.size <= maxBytes) return file;
    throw new Error("Animated GIF exceeds the size limit");
  }

  const bitmap = await createImageBitmap(file, DECODE_OPTIONS);
  try {
    return await optimizeBitmap(params, bitmap);
  } finally {
    bitmap.close();
  }
}

export async function canDecodeImage(file: File): Promise<boolean> {
  try {
    const bitmap = await createImageBitmap(file, DECODE_OPTIONS);
    bitmap.close();
    return true;
  } catch {
    return false;
  }
}
