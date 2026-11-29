import type { Types } from "mongoose";
import type { NotificationType } from "./schemas/notifications";
import { UserNotification } from "./schemas/notifications";

interface NotificationInput {
  readonly user: Types.ObjectId;
  readonly type: NotificationType;
  readonly message: string;
  readonly referenceId: Types.ObjectId;
}

export async function notifyUser(input: NotificationInput): Promise<void> {
  try {
    await UserNotification.create({ ...input, read: false });
  } catch (error) {
    console.error("Could not create the notification", error);
  }
}

export async function forgetNotifications(
  referenceId: Types.ObjectId,
): Promise<void> {
  try {
    await UserNotification.deleteMany({ referenceId });
  } catch (error) {
    console.error("Could not delete the notifications", error);
  }
}
