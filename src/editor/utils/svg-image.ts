import { SVG } from "./svg";

export interface LoadedSvgImage {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

export function loadSvgImage(svg: string): Promise<LoadedSvgImage> {
  return new Promise((resolve, reject) => {
    const src = SVG.Encode(svg);
    const image = new Image();
    image.onload = () =>
      resolve({ src, width: image.width, height: image.height });
    image.onerror = () => reject(new Error("The icon couldn't be loaded"));
    image.src = src;
  });
}
