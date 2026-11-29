import type { IProject } from "@/db/schemas/types";
import { InlineRenameInput } from "@/editor/ui";
import { useUpdateProject } from "@/editor/projects";
import { useTabs } from "@/hooks/useTabs";
import type { OrganizationRole } from "@/utils/organizationPermissions";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { buildProjectHref } from "@/utils/projectList";
import Link from "next/link";
import { useState } from "react";
import { ProjectActionsMenu } from "./ProjectActionsMenu";
import { ProjectPreview } from "./ProjectPreview";
import { useTranslations } from "next-intl";

const MIDDLE_BUTTON = 1;
const CARD_CLASS =
  "flex flex-col overflow-hidden rounded-xl border border-edge bg-panel outline-none transition-[border-color,box-shadow] duration-150 hover:border-line-muted hover:shadow-sm focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none";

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
  const { formatEditedAt } = usePastDateFormat();
  const updateProject = useUpdateProject();

  const [isRenaming, setIsRenaming] = useState(false);

  const name = updateProject.isPending
    ? updateProject.variables.name
    : project.name;
  const edited = formatEditedAt(project.updatedAt, now);

  const handleStartRename = () => setIsRenaming(true);
  const handleEndRename = () => setIsRenaming(false);
  const handleRename = (nextName: string) =>
    updateProject.mutate({
      _id: project._id,
      name: nextName,
      isPublic: project.isPublic,
    });

  const handleOpen = () => addTab(project);
  const handleAuxClick = (event: React.MouseEvent) => {
    if (event.button === MIDDLE_BUTTON) addTab(project);
  };

  const content = (
    <>
      <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-field">
        <ProjectPreview
          previewUrl={project.previewUrl}
          imageClassName="absolute inset-0 size-full object-cover"
          iconClassName="size-8"
        />
      </div>
      <div className="flex flex-col gap-0.5 p-3">
        {isRenaming ? (
          <InlineRenameInput
            label={project.name}
            ariaLabel={t("projectName")}
            onCommit={handleRename}
            onClose={handleEndRename}
            variant="underline"
          />
        ) : (
          <p title={name} className="truncate text-xs font-semibold text-text">
            {name}
          </p>
        )}
        <p
          title={edited.title}
          className="truncate text-2xs text-subtle tabular-nums"
        >
          {edited.label}
        </p>
      </div>
    </>
  );

  return (
    <ProjectActionsMenu
      project={project}
      role={role}
      className="min-w-0"
      buttonClassName="absolute top-2 right-2 bg-panel/80 backdrop-blur-sm"
      onRename={handleStartRename}
      onDelete={onDelete}
    >
      {isRenaming ? (
        <div className={CARD_CLASS}>{content}</div>
      ) : (
        <Link
          href={buildProjectHref(project._id)}
          draggable={false}
          onClick={handleOpen}
          onAuxClick={handleAuxClick}
          className={CARD_CLASS}
        >
          {content}
        </Link>
      )}
    </ProjectActionsMenu>
  );
}
