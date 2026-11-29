import mongoose from "mongoose";
import { deleteProjectAssets } from "./assets";
import { deleteProjectDocuments } from "./projectDocument";
import { Project } from "./schemas/projects";

export async function deleteProjectWithDocuments(
  projectId: string,
): Promise<boolean> {
  await deleteProjectAssets(projectId);
  return mongoose.connection.transaction(async (session) => {
    await deleteProjectDocuments(
      [new mongoose.Types.ObjectId(projectId)],
      session,
    );
    const deleted = await Project.deleteOne({ _id: projectId }, { session });
    return deleted.deletedCount === 1;
  });
}
