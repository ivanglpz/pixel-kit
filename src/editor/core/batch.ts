import type { Command, RejectReason } from "./commands/types";
import type { DocumentState } from "./document";
import { reduceCommand } from "./reducer";

export type BatchResult =
  | {
      readonly kind: "ok";
      readonly doc: DocumentState;
      readonly changed: readonly string[];
    }
  | {
      readonly kind: "rejected";
      readonly index: number;
      readonly reason: RejectReason;
    };

function addIds(
  current: readonly string[],
  incoming: readonly string[],
): readonly string[] {
  return [...current, ...incoming.filter((id) => !current.includes(id))];
}

function applyNext(
  result: BatchResult,
  command: Command,
  index: number,
): BatchResult {
  if (result.kind === "rejected") return result;
  const next = reduceCommand(result.doc, command);
  if (next.kind === "rejected") {
    return { kind: "rejected", index, reason: next.reason };
  }
  return {
    kind: "ok",
    doc: next.doc,
    changed: addIds(result.changed, next.changed),
  };
}

export function applyCommands(
  doc: DocumentState,
  commands: readonly Command[],
): BatchResult {
  return commands.reduce<BatchResult>(applyNext, {
    kind: "ok",
    doc,
    changed: [],
  });
}
