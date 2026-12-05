import { createCanvas, loadImage } from "@napi-rs/canvas";
import { describe, expect, it } from "vitest";
import { drawRoundedImage } from "./card-canvas";

const RECT = { x: 10, y: 10, width: 80, height: 60 };

async function solidImage() {
  const source = createCanvas(40, 30);
  const context = source.getContext("2d");
  context.fillStyle = "#ff0000";
  context.fillRect(0, 0, 40, 30);
  return loadImage(await source.encode("png"));
}

describe("drawRoundedImage", () => {
  it("paints the image inside the rect and leaves the rounded corners empty", async () => {
    const image = await solidImage();
    const canvas = createCanvas(100, 80);
    const context = canvas.getContext("2d");
    drawRoundedImage(context, image, RECT, 20);
    const center = context.getImageData(50, 40, 1, 1).data;
    const corner = context.getImageData(11, 11, 1, 1).data;
    expect(Array.from(center)).toEqual([255, 0, 0, 255]);
    expect(corner[3]).toBe(0);
  });
});
