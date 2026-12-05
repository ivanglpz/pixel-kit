import type { GateReason } from "@/editor/projects";
import type { AuthMethod, OAuthErrorCode } from "@/domain/oauth";
import type {
  ConnectClient,
  McpCopySurface,
  TokenCreationSource,
} from "@/domain/access-tokens";
import type {
  McpLandingAgent,
  McpLandingCtaLocation,
  McpLandingPrompt,
} from "@/domain/mcp-landing";
import type { UploadFailure } from "@/features/assets";
import type { VisibilityUpdateErrorKind } from "@/features/organizations";
import type { GuestEntry } from "@/domain/guest-entry";
import type { RemixGoal } from "@/domain/remix";
import type { DeviceType } from "@/utils/device-type";

export type LoginSource = "login" | "guest_gate";

export type OnboardingPath = "mcp" | "template" | "skip";

export type McpCtaSource = "gallery" | "public_view";

export type AgentEditUndoFailure =
  | "stale"
  | "unsaved"
  | "unavailable"
  | "rejected"
  | "network";

export type DesignCreatedSource = "editor" | "remix" | "mcp";

export type CodeExportFormat = "react" | "html";

export type CodeExportScope = "selection" | "page";

export type CodeExportFailure = "empty" | "clipboard";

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
  readonly project_created: Readonly<Record<string, never>>;
  readonly project_duplicated: Readonly<Record<string, never>>;
  readonly remix_clicked: {
    readonly source: "public_view" | "showcase" | "onboarding";
    readonly signed_in: boolean;
    readonly goal: RemixGoal;
  };
  readonly remix_connect_reached: Readonly<Record<string, never>>;
  readonly public_made_with_clicked: Readonly<Record<string, never>>;
  readonly project_prompt_saved: { readonly has_prompt: boolean };
  readonly gallery_prompt_copied: Readonly<Record<string, never>>;
  readonly gallery_remix_with_agent_clicked: { readonly signed_in: boolean };
  readonly onboarding_gallery_prompt_shown: Readonly<Record<string, never>>;
  readonly project_remixed: Readonly<Record<string, never>>;
  readonly selection_exported: {
    readonly format: string;
    readonly count: number;
  };
  readonly code_export_clicked: {
    readonly format: CodeExportFormat;
    readonly scope: CodeExportScope;
  };
  readonly code_export_copied: {
    readonly format: CodeExportFormat;
    readonly scope: CodeExportScope;
    readonly layers: number;
  };
  readonly code_export_failed: {
    readonly format: CodeExportFormat;
    readonly scope: CodeExportScope;
    readonly reason: CodeExportFailure;
  };
  readonly organization_created: Readonly<Record<string, never>>;
  readonly organization_renamed: Readonly<Record<string, never>>;
  readonly member_invited: { readonly role: string };
  readonly invitation_accepted: Readonly<Record<string, never>>;
  readonly asset_upload_started: { readonly count: number };
  readonly asset_uploaded: Readonly<Record<string, never>>;
  readonly asset_upload_failed: { readonly reason: UploadFailure };
  readonly organization_visibility_saved: { readonly isPublic: boolean };
  readonly organization_visibility_failed: {
    readonly reason: VisibilityUpdateErrorKind;
  };
  readonly access_token_created: { readonly source: TokenCreationSource };
  readonly mcp_cta_clicked: {
    readonly source: McpCtaSource;
    readonly signed_in: boolean;
  };
  readonly mcp_command_copied: {
    readonly client: ConnectClient;
    readonly surface: McpCopySurface;
  };
  readonly mcp_landing_viewed: { readonly signed_in: boolean };
  readonly mcp_landing_agent_selected: { readonly agent: McpLandingAgent };
  readonly mcp_landing_cta_clicked: {
    readonly location: McpLandingCtaLocation;
    readonly agent: McpLandingAgent;
    readonly signed_in: boolean;
  };
  readonly mcp_landing_config_copied: { readonly agent: McpLandingAgent };
  readonly mcp_landing_prompt_copied: {
    readonly prompt: McpLandingPrompt;
    readonly agent: McpLandingAgent;
  };
  readonly onboarding_path_chosen: { readonly path: OnboardingPath };
  readonly onboarding_connect_viewed: Readonly<Record<string, never>>;
  readonly onboarding_client_selected: { readonly client: ConnectClient };
  readonly onboarding_prompt_copied: { readonly client: ConnectClient };
  readonly onboarding_prompt_opened: { readonly client: ConnectClient };
  readonly onboarding_sample_project_created: Readonly<Record<string, never>>;
  readonly onboarding_sample_project_opened: Readonly<Record<string, never>>;
  readonly onboarding_connected: { readonly client: ConnectClient };
  readonly access_token_revoked: Readonly<Record<string, never>>;
  readonly guest_started: {
    readonly source: "template" | "remix";
    readonly entry: GuestEntry;
  };
  readonly guest_edited: { readonly source: GuestEntry };
  readonly gallery_project_opened: {
    readonly device_type: DeviceType;
    readonly editable: boolean;
  };
  readonly guest_gate_shown: { readonly reason: GateReason };
  readonly guest_login_abandoned: { readonly provider: AuthMethod };
  readonly guest_imported: { readonly droppedCount: number };
  readonly agent_edit_seen: {
    readonly tool: string;
    readonly changed_count: number;
    readonly can_undo: boolean;
  };
  readonly agent_edit_undo_clicked: { readonly tool: string };
  readonly agent_edit_undo_done: {
    readonly tool: string;
    readonly changed_count: number;
  };
  readonly agent_edit_undo_failed: {
    readonly tool: string;
    readonly reason: AgentEditUndoFailure;
  };
  readonly agent_edit_dismissed: { readonly tool: string };
}

export type AnalyticsEvent = keyof AnalyticsEvents;

export type AnalyticsEventProperties = AnalyticsEvents[AnalyticsEvent];

export type EventArgs<E extends AnalyticsEvent> =
  AnalyticsEvents[E] extends Record<string, never>
    ? readonly []
    : readonly [properties: AnalyticsEvents[E]];

export interface ServerAnalyticsEvents {
  readonly mcp_connected: Readonly<Record<string, never>>;
  readonly design_created: { readonly source: DesignCreatedSource };
  readonly code_exported: {
    readonly format: CodeExportFormat;
    readonly scope: CodeExportScope;
    readonly layers: number;
  };
  readonly project_prompt_set: { readonly source: "mcp" };
}

export type ServerAnalyticsEvent = keyof ServerAnalyticsEvents;

export type ServerAnalyticsEventProperties =
  ServerAnalyticsEvents[ServerAnalyticsEvent];

export type ServerEventArgs<E extends ServerAnalyticsEvent> =
  ServerAnalyticsEvents[E] extends Record<string, never>
    ? readonly []
    : readonly [properties: ServerAnalyticsEvents[E]];
