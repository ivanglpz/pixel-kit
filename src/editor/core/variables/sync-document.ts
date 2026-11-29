import type { DocumentState } from "../document";
import { reduceCommand } from "../reducer";
import { pageHasBindings, type SyncResult } from "./resolve";

export function syncDocumentVariables(doc: DocumentState): SyncResult {
  return doc.pages.filter(pageHasBindings).reduce<SyncResult>(
    (current, page) => {
      const result = reduceCommand(current.doc, {
        kind: "syncVariables",
        pageId: page.id,
        nodeIds: null,
      });
      return result.kind === "rejected"
        ? current
        : {
            doc: result.doc,
            changed: [...current.changed, ...result.changed],
          };
    },
    { doc, changed: [] },
  );
}
