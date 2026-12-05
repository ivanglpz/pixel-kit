import { Schema } from "mongoose";
import { registerModel } from "./registerModel";

export const MIGRATION_LOCK_ID = "__lock__";

export interface MigrationDocument {
  _id: string;
  appliedAt?: Date;
  owner?: string;
  expiresAt?: Date;
}

const MigrationSchema = new Schema<MigrationDocument>(
  {
    _id: { type: String, required: true },
    appliedAt: { type: Date },
    owner: { type: String },
    expiresAt: { type: Date },
  },
  { versionKey: false },
);

export const Migration = registerModel<MigrationDocument>(
  "_migrations",
  () => MigrationSchema,
);
