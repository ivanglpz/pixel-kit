import type { Document, Types } from "mongoose";
import mongoose, { Schema } from "mongoose";
import type { StoredOrganizationRole } from "@/utils/organizationPermissions";
import { ORGANIZATION_ROLES } from "@/utils/organizationPermissions";

export type Role = StoredOrganizationRole;

export interface IOrganizationMember {
  user: Types.ObjectId;
  role: Role;
}

export interface IOrganization extends Document {
  name: string;
  members: IOrganizationMember[];
}

const OrganizationMemberSchema = new Schema<IOrganizationMember>({
  user: { type: Schema.Types.ObjectId, ref: "users", required: true },
  role: {
    type: String,
    enum: ORGANIZATION_ROLES,
    required: true,
  },
});

const OrganizationSchema: Schema<IOrganization> = new Schema({
  name: { type: String, required: true },
  members: { type: [OrganizationMemberSchema], default: [] },
});

OrganizationSchema.index({ "members.user": 1 });

export const Organization =
  mongoose.models.organizations ||
  mongoose.model<IOrganization>("organizations", OrganizationSchema);
