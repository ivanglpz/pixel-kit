export const GATE_ACTIONS = [
  "export",
  "share",
  "upload",
  "newProject",
  "save",
] as const;

export type GateAction = (typeof GATE_ACTIONS)[number];

export type GateReason = GateAction;

export type EditorModeKind = "cloud" | "guest";

export function gateReasonFor(
  mode: EditorModeKind,
  action: GateAction,
): GateReason | null {
  switch (mode) {
    case "cloud":
      return null;
    case "guest":
      return action;
  }
}
