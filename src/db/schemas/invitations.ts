import type { Document, Types } from "mongoose";
import mongoose, { Schema } from "mongoose";
import type { Role } from "./organizations";

export type InvitationStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled";

export interface IOrganizationInvitation extends Document {
  organization: Types.ObjectId;
  email: string;
  role: Role;
  invitedBy: Types.ObjectId;
  status: InvitationStatus;
  createdAt: Date;
  expiresAt: Date;
}

const OrganizationInvitationSchema = new Schema<IOrganizationInvitation>({
  organization: {
    type: Schema.Types.ObjectId,
    ref: "organizations",
    required: true,
  },
  email: { type: String, required: true },
  role: { type: String, enum: ["admin", "member"], required: true },
  invitedBy: { type: Schema.Types.ObjectId, ref: "users", required: true },
  status: {
    type: String,
    enum: ["pending", "accepted", "rejected", "cancelled"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
});

OrganizationInvitationSchema.index({ email: 1, status: 1 });
OrganizationInvitationSchema.index({ organization: 1 });

export const OrganizationInvitation =
  mongoose.models.organizationinvitations ||
  mongoose.model<IOrganizationInvitation>(
    "organizationinvitations",
    OrganizationInvitationSchema,
  );
