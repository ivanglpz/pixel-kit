import {
  DEFAULT_COMPONENT_NAME,
  exportPageCode,
  type CodeExport,
  type CodeFormat,
} from "../core/code-export";
import { buildComponentIndex } from "../core/components/index-components";
import { getCurrentPage } from "../core/document";
import type { EditorCore } from "../core/session";

export type CodeScope = "selection" | "page";

export function exportCurrentCode(
  core: EditorCore,
  format: CodeFormat,
  scope: CodeScope,
): CodeExport | null {
  const { doc, caches, selectedIds } = core.getSnapshot();
  const page = getCurrentPage(doc);
  if (page === null) return null;
  return exportPageCode(page, buildComponentIndex(doc, caches), {
    format,
    rootIds: scope === "selection" ? selectedIds : null,
    componentName: DEFAULT_COMPONENT_NAME,
  });
}
