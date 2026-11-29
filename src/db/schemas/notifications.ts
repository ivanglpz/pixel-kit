import type { Document, Types } from "mongoose";
import mongoose, { Schema } from "mongoose";

export type NotificationType =
  | "organization_invite"
  | "organization_joined"
  | "organization_removed"
  | "project_update"
  | "general";

export interface IUserNotification extends Document {
  user: Types.ObjectId;
  type: NotificationType;
  message: string;
  referenceId?: Types.ObjectId;
  read: boolean;
  createdAt: Date;
}

const UserNotificationSchema = new Schema<IUserNotification>({
  user: { type: Schema.Types.ObjectId, ref: "users", required: true },
  type: {
    type: String,
    enum: [
      "organization_invite",
      "organization_joined",
      "organization_removed",
      "project_update",
      "general",
    ],
    required: true,
  },
  message: { type: String, required: true },
  referenceId: { type: Schema.Types.ObjectId },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

UserNotificationSchema.index({ user: 1, read: 1, createdAt: -1 });
UserNotificationSchema.index({ referenceId: 1 });

export const UserNotification =
  mongoose.models.usernotifications ||
  mongoose.model<IUserNotification>(
    "usernotifications",
    UserNotificationSchema,
  );
