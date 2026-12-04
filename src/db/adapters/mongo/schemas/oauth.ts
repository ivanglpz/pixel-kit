import type { Types } from "mongoose";
import type mongoose from "mongoose";
import { Schema } from "mongoose";
import { registerModel } from "./registerModel";

export interface OAuthClientDocument {
  readonly _id: Types.ObjectId;
  readonly clientId: string;
  readonly name: string;
  readonly redirectUris: readonly string[];
  readonly createdAt: Date;
}

export interface OAuthCodeDocument {
  readonly _id: Types.ObjectId;
  readonly hash: string;
  readonly clientId: string;
  readonly userId: Types.ObjectId;
  readonly organizationId: Types.ObjectId;
  readonly scopes: readonly string[];
  readonly redirectUri: string;
  readonly codeChallenge: string;
  readonly expiresAt: Date;
  readonly usedAt: Date | null;
}

export interface OAuthGrantDocument {
  readonly _id: Types.ObjectId;
  readonly userId: Types.ObjectId;
  readonly clientId: string;
  readonly clientName: string;
  readonly organizationId: Types.ObjectId;
  readonly scopes: readonly string[];
  readonly refreshHash: string;
  readonly previousRefreshHash: string | null;
  readonly refreshExpiresAt: Date;
  readonly createdAt: Date;
  readonly revokedAt: Date | null;
}

const OAuthClientSchema = new Schema<OAuthClientDocument>({
  clientId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  redirectUris: { type: [String], required: true },
  createdAt: { type: Date, default: Date.now },
});

const OAuthCodeSchema = new Schema<OAuthCodeDocument>({
  hash: { type: String, required: true, unique: true },
  clientId: { type: String, required: true },
  userId: { type: Schema.Types.ObjectId, ref: "users", required: true },
  organizationId: {
    type: Schema.Types.ObjectId,
    ref: "organizations",
    required: true,
  },
  scopes: { type: [String], required: true },
  redirectUri: { type: String, required: true },
  codeChallenge: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  usedAt: { type: Date, default: null },
});

OAuthCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3_600 });

const OAuthGrantSchema = new Schema<OAuthGrantDocument>({
  userId: { type: Schema.Types.ObjectId, ref: "users", required: true },
  clientId: { type: String, required: true },
  clientName: { type: String, required: true },
  organizationId: {
    type: Schema.Types.ObjectId,
    ref: "organizations",
    required: true,
  },
  scopes: { type: [String], required: true },
  refreshHash: { type: String, required: true, unique: true },
  previousRefreshHash: { type: String, default: null },
  refreshExpiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
  revokedAt: { type: Date, default: null },
});

OAuthGrantSchema.index({ userId: 1, revokedAt: 1 });
OAuthGrantSchema.index({ previousRefreshHash: 1 }, { sparse: true });

export const OAuthClient: mongoose.Model<OAuthClientDocument> =
  registerModel<OAuthClientDocument>("oauthclients", () => OAuthClientSchema);

export const OAuthCode: mongoose.Model<OAuthCodeDocument> =
  registerModel<OAuthCodeDocument>("oauthcodes", () => OAuthCodeSchema);

export const OAuthGrant: mongoose.Model<OAuthGrantDocument> =
  registerModel<OAuthGrantDocument>("oauthgrants", () => OAuthGrantSchema);
