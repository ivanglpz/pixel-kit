import type { ImageRef } from "./types";
import { isRecord } from "./schema";

export const ASSET_DRAG_MIME = "application/x-pixel-kit-asset";

function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function encodeAssetDrag(image: ImageRef): string {
  return JSON.stringify({
    src: image.src,
    width: image.width,
    height: image.height,
    name: image.name,
  });
}

export function parseAssetDragPayload(raw: string): ImageRef | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      typeof parsed.src !== "string" ||
      parsed.src === "" ||
      typeof parsed.name !== "string" ||
      !isPositiveNumber(parsed.width) ||
      !isPositiveNumber(parsed.height)
    ) {
      return null;
    }
    return {
      src: parsed.src,
      width: parsed.width,
      height: parsed.height,
      name: parsed.name,
    };
  } catch {
    return null;
  }
}

export const COMPONENT_DRAG_MIME = "application/x-pixel-kit-component";

export function parseComponentDragPayload(raw: string): string | null {
  const id = raw.trim();
  return id === "" ? null : id;
}
