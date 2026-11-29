import type { VariableOpRejectReason } from "@/editor/variables";

export type VariableChangeFailure =
  | VariableOpRejectReason
  | "conflict"
  | "forbidden"
  | "not-found"
  | "network"
  | "unknown";

const FAILURE_MESSAGES: Readonly<Record<VariableChangeFailure, string>> = {
  "duplicate-id": "Couldn't save the variable. Try again.",
  "duplicate-name": "A variable with that name already exists.",
  "unknown-variable": "That variable was deleted somewhere else.",
  "unknown-mode": "That mode no longer exists.",
  "missing-mode-value": "Every mode needs a value.",
  "type-mismatch": "That value doesn't fit this variable's type.",
  "too-many-variables": "This organization reached the variable limit.",
  conflict: "The variables changed somewhere else. Try again.",
  forbidden: "You don't have permission to edit variables.",
  "not-found": "These variables aren't available anymore.",
  network: "Couldn't reach the server. Try again.",
  unknown: "Couldn't save the variable. Try again.",
};

export function describeVariableChangeFailure(
  reason: VariableChangeFailure,
): string {
  return FAILURE_MESSAGES[reason];
}
