import type { Types } from "mongoose";
import type mongoose from "mongoose";
import { Schema } from "mongoose";
import { AGENT_EDIT_RETENTION_SECONDS } from "@/domain/agent-edit";
import { registerModel } from "./registerModel";

export interface AgentEditDocument {
  readonly _id: Types.ObjectId;
  readonly projectId: Types.ObjectId;
  readonly rev: number;
  readonly fromRev: number;
  readonly tool: string;
  readonly pageId: string | null;
  readonly changedIds: readonly string[];
  readonly undoJson: string | null;
  readonly canUndo: boolean;
  readonly createdAt: Date;
}

const AgentEditSchema = new Schema<AgentEditDocument>({
  projectId: { type: Schema.Types.ObjectId, required: true },
  rev: { type: Number, required: true },
  fromRev: { type: Number, required: true },
  tool: { type: String, required: true },
  pageId: { type: String, default: null },
  changedIds: { type: [String], default: [] },
  undoJson: { type: String, default: null },
  canUndo: { type: Boolean, default: false },
  createdAt: { type: Date, required: true },
});

AgentEditSchema.index({ projectId: 1 }, { unique: true });
AgentEditSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: AGENT_EDIT_RETENTION_SECONDS },
);

export const AgentEdit: mongoose.Model<AgentEditDocument> =
  registerModel<AgentEditDocument>("agentedits", () => AgentEditSchema);
