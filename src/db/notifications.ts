import { getDatabase } from "./ports/database";
import type { NewNotificationRecord } from "./ports/records";

export async function notifyUser(input: NewNotificationRecord): Promise<void> {
  try {
    const db = await getDatabase();
    await db.notifications.create(input);
  } catch (error) {
    console.error("Could not create the notification", error);
  }
}

export async function forgetNotifications(referenceId: string): Promise<void> {
  try {
    const db = await getDatabase();
    await db.notifications.deleteForReference(referenceId);
  } catch (error) {
    console.error("Could not delete the notifications", error);
  }
}
