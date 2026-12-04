import type { AgentContext } from "@/db/accessTokens";
import {
  checkConfirmation,
  confirmationCodeFor,
  confirmationHint,
  staleConfirmationMessage,
} from "./confirmation";
import { AgentToolError } from "./define-tool";
import { toToon } from "./encode";

export interface DeleteGateInput {
  readonly ctx: AgentContext;
  readonly tool: string;
  readonly targetId: string;
  readonly state: string;
  readonly confirm: string | null;
}

export type DeleteGate =
  | { readonly kind: "confirmed" }
  | { readonly kind: "preview"; readonly code: string };

export function gateDeletion(input: DeleteGateInput): DeleteGate {
  const code = confirmationCodeFor({
    tokenId: input.ctx.tokenId,
    tool: input.tool,
    targetId: input.targetId,
    state: input.state,
  });
  const check = checkConfirmation(input.confirm, code);
  if (check === "mismatch") {
    throw new AgentToolError("conflict", staleConfirmationMessage(input.tool));
  }
  return check === "confirmed"
    ? { kind: "confirmed" }
    : { kind: "preview", code };
}

export function previewText(
  tool: string,
  code: string,
  details: Readonly<Record<string, unknown>>,
): string {
  return toToon({
    deleted: false,
    confirmationRequired: true,
    wouldDelete: details,
    confirm: code,
    message: confirmationHint(tool, code),
  });
}
