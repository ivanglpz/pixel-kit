import mongoose, { Schema, type Types } from "mongoose";

export interface StoredVariableMode {
  readonly id: string;
  readonly name: string;
}

export interface VariableCollectionDocument {
  readonly _id: Types.ObjectId;
  readonly collectionId: string;
  readonly organizationId: Types.ObjectId;
  readonly name: string;
  readonly modes: readonly StoredVariableMode[];
  readonly defaultModeId: string;
  readonly variables: readonly unknown[];
  readonly rev: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

const VariableModeSchema = new Schema<StoredVariableMode>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
  },
  { _id: false },
);

const VariableCollectionSchema = new Schema<VariableCollectionDocument>(
  {
    collectionId: { type: String, required: true },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "organizations",
      required: true,
    },
    name: { type: String, required: true },
    modes: { type: [VariableModeSchema], default: [] },
    defaultModeId: { type: String, required: true },
    variables: { type: [Schema.Types.Mixed], default: [] },
    rev: { type: Number, required: true, default: 0 },
  },
  { versionKey: false, timestamps: true },
);

VariableCollectionSchema.index(
  { organizationId: 1, name: 1 },
  { unique: true },
);
VariableCollectionSchema.index({ collectionId: 1 }, { unique: true });

export const VariableCollectionModel =
  (mongoose.models.variableCollections as
    | mongoose.Model<VariableCollectionDocument>
    | undefined) ??
  mongoose.model<VariableCollectionDocument>(
    "variableCollections",
    VariableCollectionSchema,
  );
