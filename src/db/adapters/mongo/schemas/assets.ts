import mongoose, { Schema, type Types } from "mongoose";
import {
  STORAGE_PROVIDER_IDS,
  type AssetPurpose,
  type StorageProviderId,
} from "@/domain/assets";

export interface AssetDocument {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  purpose: AssetPurpose;
  provider: StorageProviderId;
  storageKey: string;
  url: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  createdAt: Date;
  updatedAt: Date;
}

const AssetSchema = new Schema<AssetDocument>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "organizations",
      required: true,
    },
    projectId: { type: Schema.Types.ObjectId, ref: "projects", required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "users", required: true },
    purpose: {
      type: String,
      enum: ["upload", "thumbnail"],
      required: true,
    },
    provider: { type: String, enum: STORAGE_PROVIDER_IDS, required: true },
    storageKey: { type: String, required: true },
    url: { type: String, required: true },
    name: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
  },
  { versionKey: false, timestamps: true },
);

AssetSchema.index({ organizationId: 1, purpose: 1, _id: -1 });
AssetSchema.index({ projectId: 1, purpose: 1, _id: -1 });
AssetSchema.index({ provider: 1, storageKey: 1 });
AssetSchema.index(
  { projectId: 1 },
  { unique: true, partialFilterExpression: { purpose: "thumbnail" } },
);

export const Asset =
  (mongoose.models.assets as mongoose.Model<AssetDocument> | undefined) ??
  mongoose.model<AssetDocument>("assets", AssetSchema);
