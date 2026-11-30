import type { IProject } from "@/db/ports/records";
import { useRenameProject } from "@/editor/projects";
import { useTabs } from "@/hooks/useTabs";
import type { OrganizationRole } from "@/utils/organizationPermissions";
import { buildProjectHref } from "@/utils/projectList";
import { useState } from "react";
import { ProjectActionsMenu } from "./ProjectActionsMenu";
import { ProjectCardFrame } from "./ProjectCardFrame";
import { useTranslations } from "next-intl";

interface ProjectCardProps {
  readonly project: IProject;
  readonly role: OrganizationRole;
  readonly now: Date;
  readonly onDelete: (project: IProject) => void;
}

export function ProjectCard({
  project,
  role,
  now,
  onDelete,
}: ProjectCardProps) {
  const t = useTranslations("dashboard");
  const { addTab } = useTabs();
  const renameProject = useRenameProject();

  const [isRenaming, setIsRenaming] = useState(false);

  const name = renameProject.isPending
    ? renameProject.variables.name
    : project.name;

  const handleStartRename = () => setIsRenaming(true);
  const handleEndRename = () => setIsRenaming(false);
  const handleRename = (nextName: string) =>
    renameProject.mutate({
      _id: project._id,
      name: nextName,
    });

  const handleOpen = () => addTab(project);

  return (
    <ProjectActionsMenu
      project={project}
      role={role}
      className="min-w-0"
      buttonClassName="absolute top-2 right-2 bg-panel/80 backdrop-blur-sm"
      onRename={handleStartRename}
      onDelete={onDelete}
    >
      <ProjectCardFrame
        href={buildProjectHref(project._id)}
        isShallow={false}
        previewUrl={project.previewUrl}
        name={project.name}
        displayName={name}
        nameLabel={t("projectName")}
        updatedAt={project.updatedAt}
        now={now}
        isRenaming={isRenaming}
        onRename={handleRename}
        onEndRename={handleEndRename}
        onOpen={handleOpen}
      />
    </ProjectActionsMenu>
  );
}
