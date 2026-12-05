import { describe, expect, it } from "vitest";
import { planRasterFrame } from "../renderer/raster-frame";
import { EXPORT_PIXEL_RATIO, planExport } from "./exportPlan";

describe("planExport", () => {
  it("plans one lossless job per selected layer at the highest ratio", () => {
    const jobs = planExport(["a", "b"]);
    expect(jobs.map((job) => job.fileName)).toEqual([
      "shape-1.png",
      "shape-2.png",
    ]);
    expect(jobs[0]?.request.size).toEqual({
      kind: "content",
      pixelRatio: EXPORT_PIXEL_RATIO,
      maxSide: null,
    });
  });

  it("exports a small layer at full ratio and a huge frame within safe limits", () => {
    const [job] = planExport(["a"]);
    if (job === undefined) throw new Error("job expected");
    const small = planRasterFrame(
      { left: 0, top: 0, right: 100, bottom: 50 },
      job.request,
    );
    expect([small.width, small.height]).toEqual([400, 200]);
    const huge = planRasterFrame(
      { left: 0, top: 0, right: 8000, bottom: 8000 },
      job.request,
    );
    expect(huge.width * huge.height).toBeLessThanOrEqual(64_000_000);
  });
});
