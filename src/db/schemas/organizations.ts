import type { Document, Types } from "mongoose";
import mongoose, { Schema } from "mongoose";

export type Role =
  | "owner"
  | "admin"
  | "member"
  | "developer"
  | "designer"
  | "commenter";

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
    enum: ["owner", "admin", "member", "developer", "designer", "commenter"],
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
