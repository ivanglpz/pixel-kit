import type { GateReason } from "@/editor/projects";
import type { AuthMethod } from "@/domain/oauth";

export interface AnalyticsEvents {
  readonly signed_up: { readonly method: AuthMethod };
  readonly logged_in: { readonly method: AuthMethod };
  readonly project_created: Record<string, never>;
  readonly project_duplicated: Record<string, never>;
  readonly remix_clicked: {
    readonly source: "public_view" | "showcase";
    readonly signed_in: boolean;
  };
  readonly project_remixed: Record<string, never>;
  readonly selection_exported: {
    readonly format: string;
    readonly count: number;
  };
  readonly organization_created: Record<string, never>;
  readonly member_invited: { readonly role: string };
  readonly invitation_accepted: Record<string, never>;
  readonly asset_uploaded: Record<string, never>;
  readonly access_token_created: Record<string, never>;
  readonly access_token_revoked: Record<string, never>;
  readonly guest_started: { readonly source: "template" | "remix" };
  readonly guest_gate_shown: { readonly reason: GateReason };
  readonly guest_imported: { readonly droppedCount: number };
}

export type AnalyticsEvent = keyof AnalyticsEvents;

export type AnalyticsEventProperties = AnalyticsEvents[AnalyticsEvent];

export type EventArgs<E extends AnalyticsEvent> =
  AnalyticsEvents[E] extends Record<string, never>
    ? []
    : [properties: AnalyticsEvents[E]];

export type ServerAnalyticsEvent = "mcp_connected";
