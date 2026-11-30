import { getDatabase } from "./ports/database";

export const DB_CONNECT = async (): Promise<void> => {
  await getDatabase();
};
