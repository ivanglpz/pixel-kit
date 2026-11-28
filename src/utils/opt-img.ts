const MIN_QUALITY = 0.35;
const QUALITY_STEP = 0.1;
const SCALE_STEP = 0.85;
const MIN_SIDE_PX = 320;

interface RenderStep {
  readonly scale: number;
  readonly quality: number;
}

function shrinkStep(step: RenderStep): RenderStep {
  if (step.quality > MIN_QUALITY) {
    return {
      ...step,
      quality: Math.max(MIN_QUALITY, step.quality - QUALITY_STEP),
    };
  }
  return { ...step, scale: step.scale * SCALE_STEP };
}

type OptimizeImageParams = {
  file: File;
  quality: number;
  maxSizeBytes?: number;
};

export async function optimizeImageFile(
  params: OptimizeImageParams,
): Promise<File> {
  const { file, quality, maxSizeBytes } = params;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = dataUrl;
  });

  const canvas = document.createElement("canvas");

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas context unavailable");
  }

  const targetMimeType = "image/jpeg";
  const normalizedQuality = Math.min(Math.max(quality, 1), 100) / 100;

  const renderBlob = async ({ scale, quality: currentQuality }: RenderStep) => {
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result ? resolve(result) : reject(new Error("Blob creation failed")),
        targetMimeType,
        currentQuality,
      );
    });
  };

  const renderUntilSmallEnough = async (step: RenderStep): Promise<Blob> => {
    const blob = await renderBlob(step);
    if (!maxSizeBytes || blob.size <= maxSizeBytes) return blob;

    const nextRenderStep = shrinkStep(step);
    if (canvas.width <= MIN_SIDE_PX || canvas.height <= MIN_SIDE_PX) {
      throw new Error("Image could not be optimized below 1MB");
    }

    return renderUntilSmallEnough(nextRenderStep);
  };

  const blob = await renderUntilSmallEnough({
    scale: 1,
    quality: normalizedQuality,
  });

  return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), {
    type: targetMimeType,
  });
}
