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
  readonly grantId?: Types.ObjectId | null;
  readonly organizationId?: Types.ObjectId | null;
  readonly scopes?: readonly string[] | null;
  readonly expiresAt?: Date | null;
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
  grantId: { type: Schema.Types.ObjectId, default: null },
  organizationId: { type: Schema.Types.ObjectId, default: null },
  scopes: { type: [String], default: null },
  expiresAt: { type: Date, default: null },
});

AccessTokenSchema.index({ userId: 1, revokedAt: 1 });
AccessTokenSchema.index({ grantId: 1 }, { sparse: true });
AccessTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86_400 });

export const AccessToken: mongoose.Model<AccessTokenDocument> =
  registerModel<AccessTokenDocument>("accesstokens", () => AccessTokenSchema);
