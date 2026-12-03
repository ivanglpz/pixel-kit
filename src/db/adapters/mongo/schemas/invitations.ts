import type { Document, Types } from "mongoose";
import { Schema } from "mongoose";
import { registerModel } from "./registerModel";
import type { Role } from "./organizations";
import { ASSIGNABLE_ROLES } from "@/domain/organization-permissions";

export type InvitationStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled";

export interface IOrganizationInvitation extends Document<Types.ObjectId> {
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
  email: { type: String, required: true, lowercase: true, trim: true },
  role: { type: String, enum: ASSIGNABLE_ROLES, required: true },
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
OrganizationInvitationSchema.index({ organization: 1, email: 1, status: 1 });

export const OrganizationInvitation = registerModel<IOrganizationInvitation>(
  "organizationinvitations",
  () => OrganizationInvitationSchema,
);
