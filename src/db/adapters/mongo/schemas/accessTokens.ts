import type { Types } from "mongoose";
import type mongoose from "mongoose";
import { Schema } from "mongoose";
import { registerModel } from "./registerModel";

export interface AccessTokenDocument {
  readonly _id: Types.ObjectId;
  readonly userId: Types.ObjectId;
  readonly name: string;
  readonly hash: string;
  readonly prefix: string;
  readonly createdAt: Date;
  readonly lastUsedAt: Date | null;
  readonly revokedAt: Date | null;
  readonly windowStartedAt: Date;
  readonly windowCount: number;
}

const AccessTokenSchema = new Schema<AccessTokenDocument>({
  userId: { type: Schema.Types.ObjectId, ref: "users", required: true },
  name: { type: String, required: true, trim: true },
  hash: { type: String, required: true, unique: true },
  prefix: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  lastUsedAt: { type: Date, default: null },
  revokedAt: { type: Date, default: null },
  windowStartedAt: { type: Date, default: Date.now },
  windowCount: { type: Number, default: 0 },
});

AccessTokenSchema.index({ userId: 1, revokedAt: 1 });

export const AccessToken: mongoose.Model<AccessTokenDocument> =
  registerModel<AccessTokenDocument>("accesstokens", () => AccessTokenSchema);
