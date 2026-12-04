import type { Types } from "mongoose";
import type mongoose from "mongoose";
import { Schema } from "mongoose";
import {
  AGENT_AUDIT_RETENTION_SECONDS,
  AGENT_CALL_OUTCOMES,
  AGENT_TOOL_ACCESS,
  type AgentCallOutcome,
  type AgentToolAccess,
} from "@/domain/agent-audit";
import { registerModel } from "./registerModel";

export interface AgentAuditDocument {
  readonly _id: Types.ObjectId;
  readonly userId: Types.ObjectId;
  readonly tokenId: Types.ObjectId;
  readonly organizationId: Types.ObjectId | null;
  readonly projectId: Types.ObjectId | null;
  readonly tool: string;
  readonly access: AgentToolAccess;
  readonly outcome: AgentCallOutcome;
  readonly errorCode: string | null;
  readonly durationMs: number;
  readonly createdAt: Date;
}

const AgentAuditSchema = new Schema<AgentAuditDocument>({
  userId: { type: Schema.Types.ObjectId, ref: "users", required: true },
  tokenId: { type: Schema.Types.ObjectId, required: true },
  organizationId: { type: Schema.Types.ObjectId, default: null },
  projectId: { type: Schema.Types.ObjectId, default: null },
  tool: { type: String, required: true },
  access: { type: String, enum: AGENT_TOOL_ACCESS, required: true },
  outcome: { type: String, enum: AGENT_CALL_OUTCOMES, required: true },
  errorCode: { type: String, default: null },
  durationMs: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

AgentAuditSchema.index({ userId: 1, _id: -1 });
AgentAuditSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: AGENT_AUDIT_RETENTION_SECONDS },
);

export const AgentAudit: mongoose.Model<AgentAuditDocument> =
  registerModel<AgentAuditDocument>("agentaudits", () => AgentAuditSchema);
