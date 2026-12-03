import type { IProject } from "@/domain/types";
import { useTabs } from "@/editor/projects";
import { useInlineProjectRename } from "../hooks/useInlineProjectRename";
import type { OrganizationRole } from "@/domain/organization-permissions";
import { buildProjectHref } from "@/config/routes";
import { ProjectActionsMenu } from "./ProjectActionsMenu";
import { ProjectCardFrame } from "@/components/ProjectCardFrame";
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
  const { isRenaming, name, startRename, endRename, commitRename } =
    useInlineProjectRename(project);

  const handleOpen = () => addTab(project);

  return (
    <ProjectActionsMenu
      project={project}
      role={role}
      className="min-w-0"
      buttonClassName="absolute top-2 right-2 bg-panel/80 backdrop-blur-sm"
      onRename={startRename}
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
        onRename={commitRename}
        onEndRename={endRename}
        onOpen={handleOpen}
      />
    </ProjectActionsMenu>
  );
}
