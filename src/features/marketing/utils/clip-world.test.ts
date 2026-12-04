import { describe, expect, it } from "vitest";
import {
  STAGE,
  STAGE_PX,
  swatchPoint,
  toolPoint,
  UI,
  variableOptionPoint,
  variableRowPoint,
} from "@/features/marketing/utils/clip-world";

describe("clip-world layout", () => {
  it("keeps the sidebar, toolbar and inspector as the real editor columns", () => {
    expect((STAGE.sidebarRight / 100) * STAGE_PX.width).toBe(240);
    expect(
      ((STAGE.toolbarRight - STAGE.sidebarRight) / 100) * STAGE_PX.width,
    ).toBe(40);
    expect(((100 - STAGE.panelLeft) / 100) * STAGE_PX.width).toBe(256);
  });

  it("centers every tool in the toolbar column and lists them top to bottom", () => {
    const points = [0, 1, 2, 3, 4, 5].map(toolPoint);
    expect(new Set(points.map((point) => point.x))).toEqual(new Set([20.3125]));
    expect(points.map((point) => point.y)).toEqual(
      [...points.map((point) => point.y)].sort((a, b) => a - b),
    );
  });

  it("falls back to the first tool row when the index is out of range", () => {
    expect(toolPoint(99)).toEqual(toolPoint(0));
  });

  it("steps variable rows by one 28px row", () => {
    const step =
      ((variableRowPoint(1).y - variableRowPoint(0).y) / 100) * STAGE_PX.height;
    expect(step).toBeCloseTo(28);
  });

  it("puts the swatches of a draft on the row it receives", () => {
    expect(swatchPoint(2, 3).y).toBe(variableRowPoint(3).y);
    expect(swatchPoint(1, 0).x).toBeGreaterThan(swatchPoint(0, 0).x);
  });

  it("opens variable options below the header action that was clicked", () => {
    expect(variableOptionPoint(UI.fillVariable, 0).y).toBeGreaterThan(
      UI.fillVariable.y,
    );
    expect(variableOptionPoint(UI.radiusVariable, 1).y).toBeGreaterThan(
      variableOptionPoint(UI.radiusVariable, 0).y,
    );
  });
});
