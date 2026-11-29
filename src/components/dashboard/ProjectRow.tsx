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

export const PROJECT_ROW_GRID_CLASS =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[minmax(0,1fr)_180px_160px_28px]";

const ROW_CLASS = `${PROJECT_ROW_GRID_CLASS} h-14 border-b border-edge pr-12 pl-3 outline-none md:pr-3 transition-colors hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none`;

interface ProjectRowProps {
  readonly project: IProject;
  readonly role: OrganizationRole;
  readonly organizationName: string;
  readonly now: Date;
  readonly onDelete: (project: IProject) => void;
}

export function ProjectRow({
  project,
  role,
  organizationName,
  now,
  onDelete,
}: ProjectRowProps) {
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
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-8 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-field">
          <ProjectPreview
            previewUrl={project.previewUrl}
            imageClassName="size-full object-cover"
            iconClassName="size-4"
          />
        </div>
        {isRenaming ? (
          <InlineRenameInput
            label={project.name}
            ariaLabel={t("projectName")}
            onCommit={handleRename}
            onClose={handleEndRename}
            variant="underline"
          />
        ) : (
          <p title={name} className="truncate text-xs font-medium text-text">
            {name}
          </p>
        )}
      </div>
      <p className="hidden truncate text-2xs text-subtle md:block">
        {organizationName}
      </p>
      <p
        title={edited.title}
        className="truncate text-2xs text-subtle tabular-nums"
      >
        {edited.label}
      </p>
    </>
  );

  return (
    <ProjectActionsMenu
      project={project}
      role={role}
      className="min-w-0"
      buttonClassName="absolute top-1/2 right-3 -translate-y-1/2"
      onRename={handleStartRename}
      onDelete={onDelete}
    >
      {isRenaming ? (
        <div className={ROW_CLASS}>{content}</div>
      ) : (
        <Link
          href={buildProjectHref(project._id)}
          draggable={false}
          onClick={handleOpen}
          onAuxClick={handleAuxClick}
          className={ROW_CLASS}
        >
          {content}
        </Link>
      )}
    </ProjectActionsMenu>
  );
}
