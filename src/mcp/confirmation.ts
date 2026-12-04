import { createHash } from "node:crypto";

export interface ConfirmationTarget {
  readonly tokenId: string;
  readonly tool: string;
  readonly targetId: string;
  readonly state: string;
}

export type ConfirmationCheck = "preview" | "confirmed" | "mismatch";

const CODE_LENGTH = 16;

export function confirmationCodeFor(target: ConfirmationTarget): string {
  return createHash("sha256")
    .update(
      JSON.stringify([
        target.tokenId,
        target.tool,
        target.targetId,
        target.state,
      ]),
    )
    .digest("hex")
    .slice(0, CODE_LENGTH);
}

export function checkConfirmation(
  provided: string | null,
  expected: string,
): ConfirmationCheck {
  if (provided === null) return "preview";
  return provided === expected ? "confirmed" : "mismatch";
}

export function confirmationHint(tool: string, code: string): string {
  return `Nothing was deleted. Show this preview to the user. To delete, call ${tool} again with the same arguments and confirm "${code}".`;
}

export function staleConfirmationMessage(tool: string): string {
  return `confirm doesn't match the current state of the target: it changed since the preview or the code is wrong. Call ${tool} without confirm to get a new preview.`;
}
