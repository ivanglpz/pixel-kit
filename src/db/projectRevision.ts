import { Project } from "./schemas/projects";

interface StoredRevision {
  readonly rev: number | null;
}

export async function findProjectRevision(
  projectId: string,
): Promise<number | null> {
  const project = await Project.findById(projectId)
    .select("rev")
    .lean<StoredRevision>();
  if (project === null) return null;
  return typeof project.rev === "number" ? project.rev : 0;
}
