import { loadImage } from "@napi-rs/canvas";
import { describe, expect, it } from "vitest";
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "@/config/seo";
import { renderProjectCard } from "./project-card";

describe("renderProjectCard", () => {
  it("renders a 1200x630 card even without a preview", async () => {
    const png = await renderProjectCard({
      name: "Landing",
      authorName: "Ana",
      organizationName: null,
      previewUrl: "",
      badge: "Shared design",
      madeWith: "Made with Pixel Kit",
      site: "pixelkit.test",
    });
    const image = await loadImage(png);
    expect(image.width).toBe(OG_IMAGE_WIDTH);
    expect(image.height).toBe(OG_IMAGE_HEIGHT);
  });
});
