import type { Types } from "mongoose";
import { Schema } from "mongoose";
import { registerModel } from "./registerModel";

type UserSchema = {
  _id: Types.ObjectId;
  email: string;
  password: string | null;
  fullName: string;
  oauthAccounts: { provider: string; providerUserId: string; email?: string }[];
  photoUrl?: string | null;
  passwordUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

const NewUserSchema: Schema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: false,
    },
    fullName: {
      type: String,
      required: true,
    },
    photoUrl: {
      type: String,
      required: false,
    },
    passwordUpdatedAt: { type: Date, default: Date.now },
    oauthAccounts: {
      type: [
        {
          _id: false,
          provider: { type: String, required: true },
          providerUserId: { type: String, required: true },
          email: { type: String, required: false },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

NewUserSchema.index(
  { "oauthAccounts.provider": 1, "oauthAccounts.providerUserId": 1 },
  {
    unique: true,
    partialFilterExpression: {
      "oauthAccounts.providerUserId": { $exists: true },
    },
  },
);

export const UserSchema = registerModel<UserSchema>(
  "users",
  () => NewUserSchema,
);
