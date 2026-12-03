import { Types } from "mongoose";
import type {
  NewNotificationRecord,
  NotificationContent,
} from "@/db/ports/records";
import type { NotificationsRepository } from "@/db/ports/repositories";
import { UserNotification } from "./schemas/notifications";
import { sessionOptions, type MongoSession } from "./session";

function createNotification(session: MongoSession) {
  return async (input: NewNotificationRecord): Promise<void> => {
    await UserNotification.create(
      [
        {
          user: new Types.ObjectId(input.userId),
          type: input.type,
          message: input.message,
          referenceId: new Types.ObjectId(input.referenceId),
          read: false,
        },
      ],
      sessionOptions(session),
    );
  };
}

function replaceForReference(session: MongoSession) {
  return async (
    userId: string,
    referenceId: string,
    content: NotificationContent,
  ): Promise<void> => {
    await UserNotification.updateMany(
      {
        user: new Types.ObjectId(userId),
        referenceId: new Types.ObjectId(referenceId),
      },
      {
        $set: { type: content.type, message: content.message, read: false },
      },
      sessionOptions(session),
    );
  };
}

function deleteForReference(session: MongoSession) {
  return async (referenceId: string): Promise<void> => {
    await UserNotification.deleteMany(
      { referenceId: new Types.ObjectId(referenceId) },
      sessionOptions(session),
    );
  };
}

export function createMongoNotifications(
  session: MongoSession,
): NotificationsRepository {
  return {
    create: createNotification(session),
    replaceForReference: replaceForReference(session),
    deleteForReference: deleteForReference(session),
  };
}
