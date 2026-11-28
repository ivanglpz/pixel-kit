import { formats } from "../constants/formats";
import type { RasterizeRequest } from "../renderer/protocol";

export type ExportFormat = keyof typeof formats;

export interface ExportJob {
  readonly fileName: string;
  readonly request: RasterizeRequest;
}

export const DEFAULT_EXPORT_FORMAT: ExportFormat = "HIGH";

export function isExportFormat(value: string): value is ExportFormat {
  return Object.hasOwn(formats, value);
}

export function planExport(
  selectedIds: readonly string[],
  format: ExportFormat,
): readonly ExportJob[] {
  return selectedIds.map((id, index) => ({
    fileName: `shape-${index + 1}.png`,
    request: {
      rootIds: [id],
      pixelRatio: formats[format],
      margin: 0,
      maxSide: null,
    },
  }));
}
