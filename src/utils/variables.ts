import type { VariableOpRejectReason } from "@/editor/variables";

export type VariableChangeFailure =
  | VariableOpRejectReason
  | "conflict"
  | "forbidden"
  | "not-found"
  | "network"
  | "unknown";
