export type RemoteRevisionDecision = "none" | "wait" | "reload" | "ask";

export interface RemoteRevisionState {
  readonly remoteRev: number | null;
  readonly localRev: number | null;
  readonly hasUnsavedChanges: boolean;
  readonly isSaving: boolean;
}

export function decideRemoteRevision(
  state: RemoteRevisionState,
): RemoteRevisionDecision {
  if (state.remoteRev === null || state.localRev === null) return "none";
  if (state.remoteRev <= state.localRev) return "none";
  if (state.isSaving) return "wait";
  return state.hasUnsavedChanges ? "ask" : "reload";
}

export interface ExternalChangeDialogInput {
  readonly wasOpen: boolean;
  readonly decision: RemoteRevisionDecision;
  readonly hasConflict: boolean;
  readonly hasUnsavedChanges: boolean;
  readonly isChoicePending: boolean;
  readonly hasChoiceFailed: boolean;
}

export function isExternalChangeDialogOpen(
  input: ExternalChangeDialogInput,
): boolean {
  if (input.isChoicePending || input.hasChoiceFailed) return true;
  if (input.decision === "ask") return true;
  if (input.hasConflict && input.hasUnsavedChanges) return true;
  return input.wasOpen && (input.hasConflict || input.decision !== "none");
}
