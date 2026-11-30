import { getDatabase } from "./ports/database";

export async function findProjectRevision(
  projectId: string,
): Promise<number | null> {
  const db = await getDatabase();
  const revision = await db.projects.findRevision(projectId);
  return revision === null ? null : revision.rev;
}
