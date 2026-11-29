import { getPage, type DocumentState } from "../document";
import {
  rejected,
  type CommandResult,
  type SetPageVariableModeCommand,
  type SyncVariablesCommand,
} from "./types";

export function setPageVariableMode(
  doc: DocumentState,
  command: SetPageVariableModeCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  if (page.variableModeId === command.modeId) {
    return { kind: "ok", doc, changed: [] };
  }
  return {
    kind: "ok",
    doc: {
      ...doc,
      pages: doc.pages.map((candidate) =>
        candidate.id === page.id
          ? { ...candidate, variableModeId: command.modeId }
          : candidate,
      ),
      version: doc.version + 1,
    },
    changed: [],
  };
}

export function syncVariables(
  doc: DocumentState,
  command: SyncVariablesCommand,
): CommandResult {
  if (getPage(doc, command.pageId) === null) return rejected("unknown-page");
  return { kind: "ok", doc, changed: [] };
}
