import type { GateReason } from "@/editor/projects";
import type { AuthMethod, OAuthErrorCode } from "@/domain/oauth";
import type { UploadFailure } from "@/features/assets";
import type { VisibilityUpdateErrorKind } from "@/features/organizations";

export type LoginSource = "login" | "guest_gate";

export interface AnalyticsEvents {
  readonly signed_up: { readonly method: AuthMethod };
  readonly logged_in: { readonly method: AuthMethod };
  readonly login_started: {
    readonly provider: AuthMethod;
    readonly source: LoginSource;
  };
  readonly login_failed: {
    readonly provider: AuthMethod | "unknown";
    readonly reason: OAuthErrorCode;
  };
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
  readonly asset_upload_started: { readonly count: number };
  readonly asset_uploaded: Record<string, never>;
  readonly asset_upload_failed: { readonly reason: UploadFailure };
  readonly organization_visibility_saved: { readonly isPublic: boolean };
  readonly organization_visibility_failed: {
    readonly reason: VisibilityUpdateErrorKind;
  };
  readonly access_token_created: Record<string, never>;
  readonly access_token_revoked: Record<string, never>;
  readonly guest_started: { readonly source: "template" | "remix" };
  readonly guest_edited: Record<string, never>;
  readonly guest_gate_shown: { readonly reason: GateReason };
  readonly guest_login_abandoned: { readonly provider: AuthMethod };
  readonly guest_imported: { readonly droppedCount: number };
}

export type AnalyticsEvent = keyof AnalyticsEvents;

export type AnalyticsEventProperties = AnalyticsEvents[AnalyticsEvent];

export type EventArgs<E extends AnalyticsEvent> =
  AnalyticsEvents[E] extends Record<string, never>
    ? []
    : [properties: AnalyticsEvents[E]];

export type ServerAnalyticsEvent = "mcp_connected";
