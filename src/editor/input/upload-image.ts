import { toast } from "sonner";
import type { ImageRef } from "../core/types";
import { optimizeImageFile } from "@/utils/opt-img";
import { isSupportedImageType } from "./paste";

const IMAGE_QUALITY = 25;
const OPTIMIZING_TOAST_MS = 4000;

interface UploadedPhoto {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly url: string;
}

function toImageRef(photo: UploadedPhoto): ImageRef {
  return {
    src: photo.url,
    width: photo.width,
    height: photo.height,
    name: photo.name,
  };
}

export async function uploadPastedImage(
  file: File,
  upload: (file: File) => Promise<UploadedPhoto>,
): Promise<ImageRef | null> {
  if (!isSupportedImageType(file.type)) {
    toast.error("Invalid image format");
    return null;
  }
  toast.info("Optimizing image...", { duration: OPTIMIZING_TOAST_MS });
  const optimized = await optimizeImageFile({
    file,
    quality: IMAGE_QUALITY,
  }).catch(() => null);
  if (optimized === null) {
    toast.error("The image couldn't be optimized");
    return null;
  }
  const photo = await upload(optimized).catch(() => null);
  if (photo === null) return null;
  toast.success("Image uploaded successfully!");
  return toImageRef(photo);
}
