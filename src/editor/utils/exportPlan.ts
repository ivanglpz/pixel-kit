import type { RasterizeRequest } from "../renderer/protocol";

export interface ExportJob {
  readonly fileName: string;
  readonly request: RasterizeRequest;
}

export const EXPORT_PIXEL_RATIO = 4;

export function planExport(
  selectedIds: readonly string[],
): readonly ExportJob[] {
  return selectedIds.map((id, index) => ({
    fileName: `shape-${index + 1}.png`,
    request: {
      rootIds: [id],
      margin: 0,
      size: { kind: "content", pixelRatio: EXPORT_PIXEL_RATIO, maxSide: null },
    },
  }));
}
