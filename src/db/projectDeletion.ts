import { deleteProjectAssets } from "./assets";
import { getDatabase } from "./ports/database";

export async function deleteProjectWithDocuments(
  projectId: string,
): Promise<boolean> {
  await deleteProjectAssets(projectId);
  const db = await getDatabase();
  return db.transaction(async (tx) => {
    await tx.documents.deleteForProjects([projectId]);
    await tx.slugs.releaseProjectSlugs([projectId]);
    const deletedCount = await tx.projects.deleteMany([projectId]);
    return deletedCount === 1;
  });
}
