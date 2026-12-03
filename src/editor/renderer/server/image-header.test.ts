import { describe, expect, it } from "vitest";
import { checkImageBytes, readImageHeader } from "./image-header";

const MAX_SIDE = 4096;

function png(width: number, height: number): Buffer {
  const bytes = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0);
  bytes.writeUInt32BE(13, 8);
  bytes.write("IHDR", 12, "ascii");
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

function gif(width: number, height: number): Buffer {
  const bytes = Buffer.alloc(10);
  bytes.write("GIF89a", 0, "ascii");
  bytes.writeUInt16LE(width, 6);
  bytes.writeUInt16LE(height, 8);
  return bytes;
}

function jpeg(width: number, height: number): Buffer {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]);
  const sof = Buffer.alloc(11);
  sof.writeUInt8(0xff, 0);
  sof.writeUInt8(0xc0, 1);
  sof.writeUInt16BE(9, 2);
  sof.writeUInt8(8, 4);
  sof.writeUInt16BE(height, 5);
  sof.writeUInt16BE(width, 7);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof]);
}

function webpVp8x(width: number, height: number): Buffer {
  const bytes = Buffer.alloc(30);
  bytes.write("RIFF", 0, "ascii");
  bytes.write("WEBP", 8, "ascii");
  bytes.write("VP8X", 12, "ascii");
  bytes.writeUIntLE(width - 1, 24, 3);
  bytes.writeUIntLE(height - 1, 27, 3);
  return bytes;
}

function webpLossless(width: number, height: number): Buffer {
  const bytes = Buffer.alloc(30);
  bytes.write("RIFF", 0, "ascii");
  bytes.write("WEBP", 8, "ascii");
  bytes.write("VP8L", 12, "ascii");
  bytes.writeUInt8(0x2f, 20);
  bytes.writeUInt32LE((width - 1) | ((height - 1) << 14), 21);
  return bytes;
}

function svg(text: string): Buffer {
  return Buffer.from(text, "utf8");
}

describe("readImageHeader", () => {
  it("reads the size of PNG, GIF, JPEG and WebP headers", () => {
    expect(readImageHeader(png(640, 480))).toEqual({
      kind: "raster",
      size: { width: 640, height: 480 },
    });
    expect(readImageHeader(gif(32, 16))).toEqual({
      kind: "raster",
      size: { width: 32, height: 16 },
    });
    expect(readImageHeader(jpeg(1920, 1080))).toEqual({
      kind: "raster",
      size: { width: 1920, height: 1080 },
    });
    expect(readImageHeader(webpVp8x(3000, 2000))).toEqual({
      kind: "raster",
      size: { width: 3000, height: 2000 },
    });
    expect(readImageHeader(webpLossless(100, 50))).toEqual({
      kind: "raster",
      size: { width: 100, height: 50 },
    });
  });
});

describe("readImageHeader SVG", () => {
  it("reads an SVG size from width and height, or from the viewBox", () => {
    expect(
      readImageHeader(svg('<svg xmlns="x" width="120" height="40px"></svg>')),
    ).toEqual({ kind: "svg", size: { width: 120, height: 40 } });
    expect(readImageHeader(svg('<svg viewBox="0 0 24 12"></svg>'))).toEqual({
      kind: "svg",
      size: { width: 24, height: 12 },
    });
  });

  it("derives the missing SVG side from the viewBox ratio", () => {
    expect(
      readImageHeader(svg('<svg width="200" viewBox="0 0 40 10"></svg>')),
    ).toEqual({ kind: "svg", size: { width: 200, height: 50 } });
    expect(
      readImageHeader(svg('<svg height="30" viewBox="0 0 20 10"></svg>')),
    ).toEqual({ kind: "svg", size: { width: 60, height: 30 } });
  });

  it("uses 100×100 for an SVG without width, height or viewBox", () => {
    expect(readImageHeader(svg("<svg></svg>"))).toEqual({
      kind: "svg",
      size: { width: 100, height: 100 },
    });
  });
});

describe("readImageHeader unknown", () => {
  it("returns unknown for SVG sizes it cannot measure in px", () => {
    const unmeasurable = [
      '<svg width="100in" height="10"></svg>',
      '<svg width="10" height="50000pt" viewBox="0 0 1 1"></svg>',
      '<svg width="1em" height="1em" viewBox="0 0 24 24"></svg>',
      '<svg width="50%" viewBox="0 0 1 1"></svg>',
      '<svg width="20000"></svg>',
      '<svg viewBox="0 0 0 10"></svg>',
    ];
    unmeasurable.forEach((text) =>
      expect(readImageHeader(svg(text))).toEqual({ kind: "unknown" }),
    );
  });

  it("returns unknown for truncated or unrecognized bytes", () => {
    expect(readImageHeader(png(10, 10).subarray(0, 12))).toEqual({
      kind: "unknown",
    });
    expect(readImageHeader(Buffer.from([0xff, 0xd8, 0x00]))).toEqual({
      kind: "unknown",
    });
    expect(readImageHeader(Buffer.from("hello world"))).toEqual({
      kind: "unknown",
    });
  });
});

describe("checkImageBytes", () => {
  it("accepts an image within the size limit", () => {
    expect(checkImageBytes("image/png", png(4096, 100), MAX_SIDE)).toEqual({
      kind: "ok",
      size: { width: 4096, height: 100 },
    });
    expect(
      checkImageBytes("image/svg+xml", svg("<svg></svg>"), MAX_SIDE),
    ).toEqual({ kind: "ok", size: { width: 100, height: 100 } });
    expect(
      checkImageBytes(
        "image/svg+xml",
        svg('<svg width="400" viewBox="0 0 4 1"></svg>'),
        MAX_SIDE,
      ),
    ).toEqual({ kind: "ok", size: { width: 400, height: 100 } });
  });
});

describe("checkImageBytes limits", () => {
  it("rejects an image wider or taller than the limit", () => {
    expect(checkImageBytes("image/png", png(4097, 10), MAX_SIDE).kind).toBe(
      "failed",
    );
    expect(checkImageBytes("image/jpeg", jpeg(10, 20000), MAX_SIDE).kind).toBe(
      "failed",
    );
    expect(
      checkImageBytes(
        "image/svg+xml",
        svg('<svg width="50000" height="10"></svg>'),
        MAX_SIDE,
      ).kind,
    ).toBe("failed");
    expect(
      checkImageBytes(
        "image/svg+xml",
        svg('<svg width="20000" viewBox="0 0 1 1"></svg>'),
        MAX_SIDE,
      ).kind,
    ).toBe("failed");
    expect(
      checkImageBytes(
        "image/svg+xml",
        svg('<svg width="1e6" height="1"></svg>'),
        MAX_SIDE,
      ).kind,
    ).toBe("failed");
  });
});

describe("checkImageBytes SVG", () => {
  it("rejects an SVG with width or height in units other than px", () => {
    expect(
      checkImageBytes(
        "image/svg+xml",
        svg('<svg width="100in" height="100pt" viewBox="0 0 1 1"></svg>'),
        MAX_SIDE,
      ).kind,
    ).toBe("failed");
  });

  it("rejects an SVG that references files outside data URLs", () => {
    const external = [
      '<svg width="10" height="10"><image href="/etc/passwd"/></svg>',
      '<svg width="10" height="10"><image xlink:href="file:///tmp/a.png"/></svg>',
    ];
    external.forEach((text) =>
      expect(checkImageBytes("image/svg+xml", svg(text), MAX_SIDE).kind).toBe(
        "failed",
      ),
    );
    expect(
      checkImageBytes(
        "image/svg+xml",
        svg(
          '<svg width="10" height="10"><use href="#a"/><image href="data:image/png;base64,AA"/></svg>',
        ),
        MAX_SIDE,
      ).kind,
    ).toBe("ok");
  });
});

describe("checkImageBytes types", () => {
  it("rejects a content type that is not an image", () => {
    expect(checkImageBytes("text/html", png(10, 10), MAX_SIDE).kind).toBe(
      "failed",
    );
    expect(checkImageBytes(null, png(10, 10), MAX_SIDE).kind).toBe("failed");
  });

  it("rejects an unknown format even with an image content type", () => {
    expect(
      checkImageBytes("image/png", Buffer.from("not an image"), MAX_SIDE).kind,
    ).toBe("failed");
  });
});
