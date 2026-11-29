import mongoose, { Schema } from "mongoose";

type UserSchema = {
  _id: string;
  email: string;
  password: string;
  fullName: string;
  photoUrl?: string | null;
  passwordUpdatedAt: string;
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
      required: true,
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
  },
  {
    timestamps: true,
  },
);

export const UserSchema =
  mongoose.models?.users || mongoose.model<UserSchema>("users", NewUserSchema);
