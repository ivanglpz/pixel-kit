import type { Document, Types } from "mongoose";
import { Schema } from "mongoose";
import { registerModel } from "./registerModel";
import type { StoredOrganizationRole } from "@/domain/organization-permissions";
import { ORGANIZATION_ROLES } from "@/domain/organization-permissions";
import {
  ORGANIZATION_DESCRIPTION_MAX_LENGTH,
  ORGANIZATION_WEBSITE_MAX_LENGTH,
} from "@/domain/organization-visibility";

export type Role = StoredOrganizationRole;

export interface IOrganizationMember {
  user: Types.ObjectId;
  role: Role;
}

export interface IOrganization extends Document<Types.ObjectId> {
  name: string;
  members: IOrganizationMember[];
  isPublic: boolean;
  slug?: string;
  slugChangeCount?: number;
  slugChangedAt?: Date;
  description?: string;
  websiteUrl?: string;
}

export const ORGANIZATION_SLUG_INDEX_NAME = "slug_unique_when_set";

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
  isPublic: { type: Boolean, default: false },
  slug: { type: String, required: false },
  slugChangeCount: { type: Number, default: 0 },
  slugChangedAt: { type: Date, required: false },
  description: {
    type: String,
    required: false,
    trim: true,
    maxlength: ORGANIZATION_DESCRIPTION_MAX_LENGTH,
  },
  websiteUrl: {
    type: String,
    required: false,
    maxlength: ORGANIZATION_WEBSITE_MAX_LENGTH,
  },
});

OrganizationSchema.index({ "members.user": 1 });
OrganizationSchema.index(
  { slug: 1 },
  {
    name: ORGANIZATION_SLUG_INDEX_NAME,
    unique: true,
    partialFilterExpression: { slug: { $type: "string" } },
  },
);

export const Organization = registerModel<IOrganization>(
  "organizations",
  () => OrganizationSchema,
);
