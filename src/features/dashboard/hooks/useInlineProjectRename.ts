import type { IProject } from "@/domain/types";
import { useRenameProject } from "@/editor/projects";
import { useState } from "react";

export function useInlineProjectRename(project: IProject) {
  const renameProject = useRenameProject();
  const [isRenaming, setIsRenaming] = useState(false);

  const name = renameProject.isPending
    ? renameProject.variables.name
    : project.name;

  const startRename = () => setIsRenaming(true);
  const endRename = () => setIsRenaming(false);
  const commitRename = (nextName: string) =>
    renameProject.mutate({
      _id: project._id,
      name: nextName,
    });

  return { isRenaming, name, startRename, endRename, commitRename };
}
