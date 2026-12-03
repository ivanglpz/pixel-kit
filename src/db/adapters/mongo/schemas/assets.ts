import mongoose, { Schema, type Types } from "mongoose";
import {
  STORAGE_PROVIDER_IDS,
  type AssetPurpose,
  type StorageProviderId,
} from "@/domain/assets";

export interface AssetDocument {
  readonly _id: Types.ObjectId;
  readonly organizationId: Types.ObjectId;
  readonly projectId: Types.ObjectId;
  readonly uploadedBy: Types.ObjectId;
  readonly purpose: AssetPurpose;
  readonly provider: StorageProviderId;
  readonly storageKey: string;
  readonly url: string;
  readonly name: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly width: number;
  readonly height: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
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
