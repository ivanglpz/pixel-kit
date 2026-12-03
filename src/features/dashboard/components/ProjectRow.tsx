import type { IProject } from "@/domain/types";
import { InlineRenameInput } from "@/components/InlineRenameInput";
import { useTabs } from "@/editor/projects";
import { useInlineProjectRename } from "../hooks/useInlineProjectRename";
import type { OrganizationRole } from "@/domain/organization-permissions";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { buildProjectHref } from "@/config/routes";
import Link from "next/link";
import type { ReactNode } from "react";
import { ProjectActionsMenu } from "./ProjectActionsMenu";
import { ProjectPreview } from "@/components/ProjectPreview";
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

interface ProjectRowContentProps {
  readonly project: IProject;
  readonly name: string;
  readonly isRenaming: boolean;
  readonly organizationName: string;
  readonly now: Date;
  readonly onRename: (nextName: string) => void;
  readonly onEndRename: () => void;
}

function ProjectRowName({
  project,
  name,
  isRenaming,
  onRename,
  onEndRename,
}: Pick<
  ProjectRowContentProps,
  "project" | "name" | "isRenaming" | "onRename" | "onEndRename"
>) {
  const t = useTranslations("dashboard");
  return (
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
          onCommit={onRename}
          onClose={onEndRename}
          variant="underline"
        />
      ) : (
        <p title={name} className="truncate text-xs font-medium text-text">
          {name}
        </p>
      )}
    </div>
  );
}

function ProjectRowContent({
  project,
  name,
  isRenaming,
  organizationName,
  now,
  onRename,
  onEndRename,
}: ProjectRowContentProps) {
  const { formatEditedAt } = usePastDateFormat();
  const edited = formatEditedAt(project.updatedAt, now);

  return (
    <>
      <ProjectRowName
        project={project}
        name={name}
        isRenaming={isRenaming}
        onRename={onRename}
        onEndRename={onEndRename}
      />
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
}

function ProjectRowBody({
  project,
  isRenaming,
  children,
}: {
  readonly project: IProject;
  readonly isRenaming: boolean;
  readonly children: ReactNode;
}) {
  const { addTab } = useTabs();

  const handleOpen = () => addTab(project);
  const handleAuxClick = (event: React.MouseEvent) => {
    if (event.button === MIDDLE_BUTTON) addTab(project);
  };

  if (isRenaming) return <div className={ROW_CLASS}>{children}</div>;

  return (
    <Link
      href={buildProjectHref(project._id)}
      draggable={false}
      onClick={handleOpen}
      onAuxClick={handleAuxClick}
      className={ROW_CLASS}
    >
      {children}
    </Link>
  );
}

export function ProjectRow({
  project,
  role,
  organizationName,
  now,
  onDelete,
}: ProjectRowProps) {
  const { isRenaming, name, startRename, endRename, commitRename } =
    useInlineProjectRename(project);

  const content = (
    <ProjectRowContent
      project={project}
      name={name}
      isRenaming={isRenaming}
      organizationName={organizationName}
      now={now}
      onRename={commitRename}
      onEndRename={endRename}
    />
  );

  return (
    <ProjectActionsMenu
      project={project}
      role={role}
      className="min-w-0"
      buttonClassName="absolute top-1/2 right-3 -translate-y-1/2"
      onRename={startRename}
      onDelete={onDelete}
    >
      <ProjectRowBody project={project} isRenaming={isRenaming}>
        {content}
      </ProjectRowBody>
    </ProjectActionsMenu>
  );
}
