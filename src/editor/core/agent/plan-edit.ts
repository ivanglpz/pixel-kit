import { applyCommands } from "../batch";
import type { Command, RejectReason } from "../commands/types";
import { getPage, type DocumentState } from "../document";
import { diffDocuments, MAX_OPS_PER_REQUEST, type ProjectOp } from "../ops";

export type AgentEditPlan =
  | {
      readonly kind: "planned";
      readonly doc: DocumentState;
      readonly ops: readonly ProjectOp[];
      readonly currentPageId: string | null;
      readonly changed: readonly string[];
    }
  | {
      readonly kind: "rejected";
      readonly index: number;
      readonly reason: RejectReason;
    }
  | { readonly kind: "too-large"; readonly opCount: number };

function keptPageId(saved: DocumentState, next: DocumentState): string | null {
  return saved.currentPageId !== null &&
    getPage(next, saved.currentPageId) !== null
    ? saved.currentPageId
    : next.currentPageId;
}

export function planAgentEdit(
  saved: DocumentState,
  commands: readonly Command[],
): AgentEditPlan {
  return planAgentEditFrom(saved, saved, commands);
}

export function planAgentEditFrom(
  saved: DocumentState,
  base: DocumentState,
  commands: readonly Command[],
): AgentEditPlan {
  const applied = applyCommands(base, commands);
  if (applied.kind === "rejected") return applied;
  const currentPageId = keptPageId(saved, applied.doc);
  const doc = { ...applied.doc, currentPageId };
  const ops = diffDocuments(saved, doc);
  if (ops.length > MAX_OPS_PER_REQUEST) {
    return { kind: "too-large", opCount: ops.length };
  }
  return { kind: "planned", doc, ops, currentPageId, changed: applied.changed };
}
